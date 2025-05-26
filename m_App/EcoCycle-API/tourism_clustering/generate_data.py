import sys
import requests
import pandas as pd
import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.metrics import silhouette_score, confusion_matrix, classification_report
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from haversine import haversine, Unit
import overpy
import polyline
import folium
import os
import uuid
import argparse
import json
import time
from requests.exceptions import RequestException
import ast

# Determine the absolute path to the tourism_clustering directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Helper function to get the full path for files
def get_file_path(filename):
    return os.path.join(BASE_DIR, filename)

def safe_eval_list(value):
    """Safely evaluate a string representation of a list into a Python list."""
    try:
        if pd.isna(value):
            return []
        # Handle cases where value might already be a list
        if isinstance(value, list):
            return value
        # Handle string representation of a list
        if isinstance(value, str):
            # Remove any leading/trailing whitespace
            value = value.strip()
            if not value:  # Empty string
                return []
            # Use ast.literal_eval to safely evaluate the string into a list
            result = ast.literal_eval(value)
            if not isinstance(result, list):
                return []
            # Ensure all elements are strings
            return [str(item) for item in result]
        return []
    except (ValueError, SyntaxError) as e:
        sys.stderr.write(f"Error evaluating image_urls: {value} - {e}\n")
        return []

def main(start_lat, start_lon, end_lat, end_lon, db_data_json):
    generated_files = []
    
    # Step 1: Fetch Tourist Attractions Using Google Places API
    API_KEY = "AIzaSyCwXu_hZC6f6M1tuez0hWwxR0lpFg8rqxg"  # Replace with your Google API key
    BASE_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
    
    locations = [
        {"name": "Colombo", "lat": 6.9271, "lon": 79.8612},
        {"name": "Kandy", "lat": 7.2906, "lon": 80.6337},
        {"name": "Galle", "lat": 6.0535, "lon": 80.2210},
        {"name": "Sigiriya", "lat": 7.9570, "lon": 80.7603},
        {"name": "Ella", "lat": 6.8667, "lon": 81.0465},
        {"name": "Mirissa", "lat": 5.9485, "lon": 80.4718},
        {"name": "Anuradhapura", "lat": 8.3114, "lon": 80.4037},
        {"name": "Negombo", "lat": 7.2081, "lon": 79.8380},
        {"name": "Trincomalee", "lat": 8.5874, "lon": 81.2152},
        {"name": "Nuwara Eliya", "lat": 6.9497, "lon": 80.7891},
        {"name": "Polonnaruwa", "lat": 7.9403, "lon": 81.0188},
        {"name": "Dambulla", "lat": 7.8742, "lon": 80.6511},
        {"name": "Badulla", "lat": 6.9934, "lon": 81.0550},
    ]
    
    tourist_attractions = []
    for loc in locations:
        params = {
            "location": f"{loc['lat']},{loc['lon']}",
            "radius": 100000,
            "type": "tourist_attraction",
            "key": API_KEY
        }
        try:
            response = requests.get(BASE_URL, params=params)
            response.raise_for_status()
            data = response.json()
            if data.get("status") != "OK":
                sys.stderr.write(f"Google Places API error for {loc['name']}: {data.get('status')}\n")
                continue
            for place in data.get("results", []):
                tourist_attractions.append({
                    "name": place["name"],
                    "latitude": place["geometry"]["location"]["lat"],
                    "longitude": place["geometry"]["location"]["lng"],
                    "type": "attraction",
                    "category": place.get("types", [])[0] if place.get("types") else "unknown",
                    "rating": place.get("rating", 0.0),
                    "description": place.get("vicinity", "No description"),
                    "image_urls": [],  # No images from Google Places
                    "source": "google"
                })
        except RequestException as e:
            sys.stderr.write(f"Error fetching Google Places for {loc['name']}: {e}\n")
    
    if not tourist_attractions:
        sys.stderr.write("No tourist attractions fetched from Google Places API.\n")
        return {"error": "No tourist attractions fetched from Google Places API"}
    
    df_google = pd.DataFrame(tourist_attractions)
    try:
        df_google.to_csv(get_file_path("tourist_attractions_google.csv"), index=False)
        generated_files.append("tourist_attractions_google.csv")
    except Exception as e:
        sys.stderr.write(f"Error saving tourist_attractions_google.csv: {e}\n")
        return {"error": f"Failed to save Google attractions CSV: {str(e)}"}
    
    # Step 2: Fetch Tourist Attractions Using OpenStreetMap
    api = overpy.Overpass()
    query = """
    [out:json];
    node["tourism"="attraction"](5.5,79.5,9.5,81.5);
    out body;
    """
    tourist_attractions = []
    max_retries = 3
    retry_delay = 5  # Initial delay in seconds

    for attempt in range(max_retries):
        try:
            result = api.query(query)
            for node in result.nodes:
                node_name = node.tags.get("name", f"OSM_Attraction_{uuid.uuid4().hex[:8]}")
                description = node.tags.get("description", "No description")
                tourist_attractions.append({
                    "name": node_name,
                    "latitude": float(node.lat),
                    "longitude": float(node.lon),
                    "type": "attraction",
                    "category": node.tags.get("tourism", "attraction"),
                    "rating": float(node.tags.get("rating", 0.0)),
                    "description": description,
                    "image_urls": [],  # No images from OSM
                    "source": "osm"
                })
            break  # If successful, exit the retry loop
        except overpy.exception.OverpassTooManyRequests as e:
            if attempt < max_retries - 1:
                sys.stderr.write(f"OSM server load too high, retrying in {retry_delay} seconds... (Attempt {attempt + 1}/{max_retries})\n")
                time.sleep(retry_delay)
                retry_delay *= 2  # Exponential backoff
            else:
                sys.stderr.write(f"Error fetching OpenStreetMap after {max_retries} attempts: {e}\n")
        except Exception as e:
            sys.stderr.write(f"Error fetching OpenStreetMap: {e}\n")
            break

    df_osm = pd.DataFrame(tourist_attractions)
    if not df_osm.empty:
        try:
            df_osm.to_csv(get_file_path("tourist_attractions_osm.csv"), index=False)
            generated_files.append("tourist_attractions_osm.csv")
        except Exception as e:
            sys.stderr.write(f"Error saving tourist_attractions_osm.csv: {e}\n")
    else:
        sys.stderr.write("No attractions fetched from OpenStreetMap. Proceeding with Google and MongoDB data.\n")
        df_osm = pd.DataFrame(columns=["name", "latitude", "longitude", "type", "category", "rating", "description", "image_urls", "source"])
    
    # Step 3: Process MongoDB Data
    try:
        db_data = json.loads(db_data_json)
    except json.JSONDecodeError as e:
        sys.stderr.write(f"Error parsing MongoDB data JSON: {e}\n")
        return {"error": f"Failed to parse MongoDB data: {str(e)}"}
    
    df_db = pd.DataFrame(db_data)
    if not df_db.empty:
        # Ensure columns match
        required_columns = ["name", "latitude", "longitude", "type", "category", "rating", "description", "image_urls", "source"]
        # Select only required columns, fill missing ones with defaults
        df_db = df_db.reindex(columns=required_columns, fill_value=pd.NA)
        # Fill scalar fields with defaults
        df_db.fillna({
            "name": "Unknown Attraction",
            "latitude": 0.0,
            "longitude": 0.0,
            "type": "attraction",
            "category": "unknown",
            "rating": 0.0,
            "description": "No description",
            "source": "database"
        }, inplace=True)
        # Handle image_urls separately since it's a list
        if "image_urls" not in df_db.columns:
            df_db["image_urls"] = [[] for _ in range(len(df_db))]
        else:
            df_db["image_urls"] = df_db["image_urls"].apply(lambda x: x if isinstance(x, list) else [])
        # Convert columns to appropriate types
        df_db["latitude"] = pd.to_numeric(df_db["latitude"], errors="coerce")
        df_db["longitude"] = pd.to_numeric(df_db["longitude"], errors="coerce")
        df_db["rating"] = pd.to_numeric(df_db["rating"], errors="coerce")
        df_db["name"] = df_db["name"].astype(str)
        df_db["type"] = df_db["type"].astype(str)
        df_db["category"] = df_db["category"].astype(str)
        df_db["description"] = df_db["description"].astype(str)
        df_db["source"] = df_db["source"].astype(str)
        # Drop rows with invalid coordinates
        df_db = df_db.dropna(subset=["latitude", "longitude"])
        # Log the contents of df_db
        sys.stderr.write(f"MongoDB DataFrame (df_db) before combination:\n{df_db.to_string()}\n")
        sys.stderr.write(f"Number of MongoDB attractions: {len(df_db)}\n")
        try:
            df_db.to_csv(get_file_path("tourist_attractions_db.csv"), index=False)
            generated_files.append("tourist_attractions_db.csv")
        except Exception as e:
            sys.stderr.write(f"Error saving tourist_attractions_db.csv: {e}\n")
    else:
        # Create an empty DataFrame with the correct columns
        df_db = pd.DataFrame(columns=required_columns)
        sys.stderr.write("MongoDB DataFrame (df_db) is empty.\n")
    
    # Step 4: Combine All Datasets (Google, OSM, MongoDB)
    try:
        df_google = pd.read_csv(get_file_path("tourist_attractions_google.csv"))
    except (pd.errors.EmptyDataError, FileNotFoundError) as e:
        sys.stderr.write(f"Error reading tourist_attractions_google.csv: {e}\n")
        return {"error": "Google attractions CSV empty or not found"}
    
    try:
        df_osm = pd.read_csv(get_file_path("tourist_attractions_osm.csv"))
    except (pd.errors.EmptyDataError, FileNotFoundError):
        df_osm = pd.DataFrame(columns=df_google.columns)
    
    # Ensure all DataFrames have the same columns and types
    df_osm = df_osm.reindex(columns=df_google.columns, fill_value=pd.NA)
    df_db = df_db.reindex(columns=df_google.columns, fill_value=pd.NA)
    
    # Convert columns to consistent types across all DataFrames
    for df in [df_google, df_osm, df_db]:
        df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce")
        df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce")
        df["rating"] = pd.to_numeric(df["rating"], errors="coerce")
        df["name"] = df["name"].astype(str)
        df["type"] = df["type"].astype(str)
        df["category"] = df["category"].astype(str)
        df["description"] = df["description"].astype(str)
        df["source"] = df["source"].astype(str)
        df["image_urls"] = df["image_urls"].apply(lambda x: x if isinstance(x, list) else [])
        # Drop rows with invalid coordinates
        df.dropna(subset=["latitude", "longitude"], inplace=True)
    
    # Log the sizes before combination
    sys.stderr.write(f"Before combination - Google: {len(df_google)}, OSM: {len(df_osm)}, MongoDB: {len(df_db)}\n")
    
    # Combine the DataFrames
    df_combined = pd.concat([df_google, df_osm, df_db], ignore_index=True)
    
    # Log the size after combination
    sys.stderr.write(f"After combination - Total: {len(df_combined)}\n")
    
    def deduplicate_spatial(df, distance_threshold_km=0.5):
        coords = df[["latitude", "longitude"]].values
        keep_indices = []
        processed = set()
        # Sort the DataFrame to prioritize 'database' entries
        df = df.sort_values(by="source", key=lambda x: x.map({"database": 0, "google": 1, "osm": 2}))
        df = df.reset_index(drop=True)  # Reset index after sorting
        coords = df[["latitude", "longitude"]].values  # Update coords after sorting

        for i in range(len(df)):
            if i in processed:
                continue
            keep_indices.append(i)
            for j in range(i + 1, len(df)):
                if j in processed:
                    continue
                # Skip if both entries are from 'database' unless they are exact duplicates
                if df.iloc[i]["source"] == "database" and df.iloc[j]["source"] == "database":
                    if (df.iloc[i]["name"] == df.iloc[j]["name"] and
                        df.iloc[i]["latitude"] == df.iloc[j]["latitude"] and
                        df.iloc[i]["longitude"] == df.iloc[j]["longitude"]):
                        sys.stderr.write(f"Deduplicating - Keeping: {df.iloc[i]['name']} (Source: {df.iloc[i]['source']}), Removing: {df.iloc[j]['name']} (Source: {df.iloc[j]['source']}) - Exact duplicate\n")
                        processed.add(j)
                    continue
                # Calculate distance
                distance = haversine(
                    (coords[i][0], coords[i][1]),
                    (coords[j][0], coords[j][1]),
                    unit=Unit.KILOMETERS
                )
                if distance < distance_threshold_km:
                    # Log which rows are being considered duplicates
                    sys.stderr.write(f"Deduplicating - Keeping: {df.iloc[i]['name']} (Source: {df.iloc[i]['source']}), Removing: {df.iloc[j]['name']} (Source: {df.iloc[j]['source']}) - Distance: {distance:.2f} km\n")
                    processed.add(j)
        
        # Apply deduplication
        deduplicated_df = df.iloc[keep_indices].drop_duplicates(subset=["name", "latitude", "longitude"])
        sys.stderr.write(f"After deduplication - Total: {len(deduplicated_df)}\n")
        return deduplicated_df
    
    df_combined = deduplicate_spatial(df_combined)
    try:
        # Convert image_urls to string for CSV storage, but we'll parse it back later
        df_combined["image_urls"] = df_combined["image_urls"].apply(lambda x: str(x) if isinstance(x, list) else str([]))
        df_combined.to_csv(get_file_path("tourist_attractions_combined.csv"), index=False)
        generated_files.append("tourist_attractions_combined.csv")
    except Exception as e:
        sys.stderr.write(f"Error saving tourist_attractions_combined.csv: {e}\n")
        return {"error": f"Failed to save combined attractions CSV: {str(e)}"}
    
    # Step 5: Fetch Route Coordinates
    start_point = (start_lat, start_lon)
    end_point = (end_lat, end_lon)
    DIRECTIONS_URL = "https://maps.googleapis.com/maps/api/directions/json"
    params = {
        "origin": f"{start_point[0]},{start_point[1]}",
        "destination": f"{end_point[0]},{end_point[1]}",
        "mode": "driving",
        "key": API_KEY
    }
    try:
        response = requests.get(DIRECTIONS_URL, params=params)
        response.raise_for_status()
        data = response.json()
        if data["status"] == "OK":
            encoded_polyline = data["routes"][0]["overview_polyline"]["points"]
            route_coords = [(lat, lon) for lat, lon in polyline.decode(encoded_polyline)]
        elif data["status"] == "ZERO_RESULTS":
            params["mode"] = "walking"
            response = requests.get(DIRECTIONS_URL, params=params)
            response.raise_for_status()
            data = response.json()
            if data["status"] == "OK":
                encoded_polyline = data["routes"][0]["overview_polyline"]["points"]
                route_coords = [(lat, lon) for lat, lon in polyline.decode(encoded_polyline)]
            else:
                sys.stderr.write(f"Error fetching route (both driving and walking failed): {data['status']}\n")
                return {"error": f"Error fetching route: {data['status']} (tried driving and walking modes)"}
        else:
            sys.stderr.write(f"Error fetching route: {data['status']}\n")
            return {"error": f"Error fetching route: {data['status']}"}
    except RequestException as e:
        sys.stderr.write(f"Error fetching route: {str(e)}\n")
        return {"error": f"Error fetching route: {str(e)}"}
    
    route_df = pd.DataFrame(route_coords, columns=["latitude", "longitude"])
    try:
        route_df.to_csv(get_file_path("route_coordinates.csv"), index=False)
        generated_files.append("route_coordinates.csv")
    except Exception as e:
        sys.stderr.write(f"Error saving route_coordinates.csv: {e}\n")
        return {"error": f"Failed to save route coordinates CSV: {str(e)}"}
    
    # Step 6: Filter Attractions Within 2 km
    try:
        df = pd.read_csv(get_file_path("tourist_attractions_combined.csv"))
        # Convert image_urls back from string to list
        df["image_urls"] = df["image_urls"].apply(safe_eval_list)
    except Exception as e:
        sys.stderr.write(f"Error reading tourist_attractions_combined.csv: {e}\n")
        return {"error": f"Failed to read combined attractions CSV: {str(e)}"}
    
    route_coords_list = list(zip(route_df["latitude"], route_df["longitude"]))
    
    nearby_attractions = []
    for _, row in df.iterrows():
        spot_coord = (row["latitude"], row["longitude"])
        min_distance = float("inf")
        closest_route_point = None
        for route_coord in route_coords_list[::5]:
            distance = haversine(route_coord, spot_coord, unit=Unit.KILOMETERS)
            if distance < min_distance:
                min_distance = distance
                closest_route_point = route_coord
            if distance <= 2:
                nearby_attractions.append({
                    "name": row["name"],
                    "latitude": row["latitude"],
                    "longitude": row["longitude"],
                    "type": row["type"],
                    "category": row["category"],
                    "rating": row["rating"],
                    "description": row["description"],
                    "image_urls": row["image_urls"],
                    "distance_km": min_distance,
                    "closest_route_point": closest_route_point,
                    "source": row["source"]
                })
                break
    
    nearby_df = pd.DataFrame(nearby_attractions)
    if not nearby_df.empty:
        nearby_df = nearby_df.sort_values(by="distance_km")
        try:
            # Convert image_urls to string for CSV storage
            nearby_df["image_urls"] = nearby_df["image_urls"].apply(lambda x: str(x) if isinstance(x, list) else str([]))
            nearby_df.to_csv(get_file_path("nearby_attractions.csv"), index=False)
            generated_files.append("nearby_attractions.csv")
        except Exception as e:
            sys.stderr.write(f"Error saving nearby_attractions.csv: {e}\n")
    
    # Step 7: Train DBSCAN
    coords = df[["latitude", "longitude"]].values
    coords_rad = np.radians(coords)
    best_eps_km = 10
    best_silhouette = None
    best_labels = None
    eps_values = [5, 10, 15, 20]
    min_samples = 3
    
    for eps_km in eps_values:
        eps_rad = eps_km / 6371
        db = DBSCAN(eps=eps_rad, min_samples=min_samples, metric="haversine").fit(coords_rad)
        labels = db.labels_
        unique_labels = set(labels)
        if len(unique_labels) > 1 and -1 in unique_labels:
            score = silhouette_score(coords_rad, labels, metric="haversine")
            if best_silhouette is None or score > best_silhouette:
                best_silhouette = score
                best_eps_km = eps_km
                best_labels = labels
    
    if best_labels is None:
        eps_rad = 10 / 6371
        db = DBSCAN(eps=eps_rad, min_samples=min_samples, metric="haversine").fit(coords_rad)
        best_labels = db.labels_
        unique_labels = set(best_labels)
        best_silhouette = silhouette_score(coords_rad, best_labels, metric="haversine") if len(unique_labels) > 1 and -1 in unique_labels else None
    
    df["cluster"] = best_labels
    try:
        # Convert image_urls to string for CSV storage
        df["image_urls"] = df["image_urls"].apply(lambda x: str(x) if isinstance(x, list) else str([]))
        df.to_csv(get_file_path("tourist_attractions_clustered.csv"), index=False)
        generated_files.append("tourist_attractions_clustered.csv")
    except Exception as e:
        sys.stderr.write(f"Error saving tourist_attractions_clustered.csv: {e}\n")
        return {"error": f"Failed to save clustered attractions CSV: {str(e)}"}
    
    clustering_accuracy = ((best_silhouette + 1) / 2) * 100 if best_silhouette is not None else None
    
    # Detailed Clustering Results (to stderr)
    sys.stderr.write("\n=== DBSCAN Clustering Results ===\n")
    sys.stderr.write(f"Best eps: {best_eps_km} km\n")
    sys.stderr.write(f"Silhouette Score: {best_silhouette if best_silhouette is not None else 'N/A (single cluster or all noise)'}\n")
    sys.stderr.write(f"Clustering Accuracy: {clustering_accuracy if clustering_accuracy is not None else 'N/A'}%\n")
    
    # Number of clusters and noise points
    unique_labels = set(best_labels)
    num_clusters = len(unique_labels) - (1 if -1 in unique_labels else 0)
    noise_points = list(best_labels).count(-1)
    sys.stderr.write(f"Number of Clusters: {num_clusters}\n")
    sys.stderr.write(f"Noise Points (Cluster -1): {noise_points}\n")
    
    # Per-cluster details
    sys.stderr.write("\nCluster Details:\n")
    for label in sorted(unique_labels):
        if label == -1:
            continue
        cluster_df = df[df["cluster"] == label]
        sys.stderr.write(f"\nCluster {label}: {len(cluster_df)} attractions\n")
        for _, row in cluster_df.iterrows():
            sys.stderr.write(f"  - {row['name']} (Lat: {row['latitude']:.4f}, Lon: {row['longitude']:.4f})\n")
    
    if noise_points > 0:
        noise_df = df[df["cluster"] == -1]
        sys.stderr.write(f"\nNoise Points: {len(noise_df)} attractions\n")
        for _, row in noise_df.iterrows():
            sys.stderr.write(f"  - {row['name']} (Lat: {row['latitude']:.4f}, Lon: {row['longitude']:.4f})\n")
    
    # Step 8: Train Random Forest Classifier
    user_location = (start_lat, start_lon)
    df["distance_to_user"] = df.apply(
        lambda row: haversine(user_location, (row["latitude"], row["longitude"]), unit=Unit.KILOMETERS), axis=1
    )
    df["relevant"] = (df["distance_to_user"] <= 2).astype(int)
    
    X = df[["latitude", "longitude", "rating", "distance_to_user"]]
    y = df["relevant"]
    
    # Check class distribution before splitting
    sys.stderr.write("\nClass Distribution in y:\n")
    sys.stderr.write(f"Not Relevant (0): {(y == 0).sum()}\n")
    sys.stderr.write(f"Relevant (1): {(y == 1).sum()}\n")
    
    # Handle case where y has only one class
    unique_y_classes = np.unique(y)
    if len(unique_y_classes) < 2:
        sys.stderr.write("Warning: Only one class present in y. Skipping train-test split and classifier training.\n")
        accuracy = 1.0
        df["predicted_relevant"] = y
        classification_metrics = {
            "Relevant": {
                "precision": 1.0 if unique_y_classes[0] == 1 else 0.0,
                "recall": 1.0 if unique_y_classes[0] == 1 else 0.0,
                "f1-score": 1.0 if unique_y_classes[0] == 1 else 0.0
            }
        }
        sys.stderr.write("\n=== Random Forest Classifier Results ===\n")
        sys.stderr.write(f"Accuracy: {accuracy:.3f}\n")
        sys.stderr.write("\nConfusion Matrix: Skipped (only one class present)\n")
        sys.stderr.write("\nClassification Report: Skipped (only one class present)\n")
        sys.stderr.write(f"Unique class in y: {unique_y_classes[0]} (0: Not Relevant, 1: Relevant)\n")
        sys.stderr.write("\nFeature Importance: Skipped (classifier not trained)\n")
    else:
        try:
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
        except ValueError:
            sys.stderr.write("Warning: Stratified split failed, using non-stratified split.\n")
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        clf = RandomForestClassifier(n_estimators=100, random_state=42)
        clf.fit(X_train, y_train)
        y_pred = clf.predict(X_test)
        
        accuracy = accuracy_score(y_test, y_pred)
        df["predicted_relevant"] = clf.predict(X)
        
        # Detailed Classifier Results
        sys.stderr.write("\n=== Random Forest Classifier Results ===\n")
        sys.stderr.write(f"Accuracy: {accuracy:.3f}\n")
        
        # Confusion Matrix
        unique_classes = np.unique(np.concatenate([y_test, y_pred]))
        labels = [0, 1]
        cm = confusion_matrix(y_test, y_pred, labels=labels)
        sys.stderr.write("\nConfusion Matrix:\n")
        sys.stderr.write("[[True Negatives, False Positives]\n")
        sys.stderr.write(" [False Negatives, True Positives]]\n")
        sys.stderr.write(f"{cm}\n")
        
        # Classification Report
        if len(unique_classes) > 1:
            sys.stderr.write("\nClassification Report:\n")
            report = classification_report(y_test, y_pred, target_names=["Not Relevant", "Relevant"], labels=labels, zero_division=0)
            sys.stderr.write(f"{report}\n")
            classification_metrics = classification_report(y_test, y_pred, output_dict=True, labels=labels, zero_division=0)
        else:
            sys.stderr.write("\nClassification Report: Skipped (only one class present in test set)\n")
            sys.stderr.write(f"Unique class in y_test: {unique_classes[0]} (0: Not Relevant, 1: Relevant)\n")
            if unique_classes[0] == 1:
                precision = recall = f1 = 1.0 if all(y_pred == 1) else 0.0
            else:
                precision = recall = f1 = 1.0 if all(y_pred == 0) else 0.0
            classification_metrics = {
                "Relevant": {
                    "precision": precision,
                    "recall": recall,
                    "f1-score": f1
                }
            }
        
        # Feature Importance
        sys.stderr.write("\nFeature Importance:\n")
        feature_names = ["latitude", "longitude", "rating", "distance_to_user"]
        for name, importance in zip(feature_names, clf.feature_importances_):
            sys.stderr.write(f"  {name}: {importance:.4f}\n")
    
    try:
        # Convert image_urls to string for CSV storage
        df["image_urls"] = df["image_urls"].apply(lambda x: str(x) if isinstance(x, list) else str([]))
        df.to_csv(get_file_path("tourist_attractions_predicted.csv"), index=False)
        generated_files.append("tourist_attractions_predicted.csv")
    except Exception as e:
        sys.stderr.write(f"Error saving tourist_attractions_predicted.csv: {e}\n")
        return {"error": f"Failed to save predicted attractions CSV: {str(e)}"}
    
    # Step 9: Generate Ground Truth and Metrics
    ground_truth = []
    for _, row in df.iterrows():
        spot_coord = (row["latitude"], row["longitude"])
        for route_coord in route_coords_list[::5]:
            distance = haversine(route_coord, spot_coord, unit=Unit.KILOMETERS)
            if distance <= 2:
                ground_truth.append({
                    "name": row["name"],
                    "latitude": row["latitude"],
                    "longitude": row["longitude"],
                    "distance_km": distance
                })
                break
    
    ground_truth_df = pd.DataFrame(ground_truth)
    try:
        ground_truth_df.to_csv(get_file_path("ground_truth_route_attractions.csv"), index=False)
        generated_files.append("ground_truth_route_attractions.csv")
    except Exception as e:
        sys.stderr.write(f"Error saving ground_truth_route_attractions.csv: {e}\n")
    
    detected_names = set(nearby_df["name"]) if not nearby_df.empty else set()
    ground_truth_names = set(ground_truth_df["name"])
    
    true_positives = detected_names.intersection(ground_truth_names)
    false_positives = detected_names - ground_truth_names
    false_negatives = ground_truth_names - detected_names
    
    precision = recall = detection_accuracy = 0.0
    if len(detected_names.union(ground_truth_names)) > 0:
        precision = len(true_positives) / (len(true_positives) + len(false_positives)) if (len(true_positives) + len(false_positives)) > 0 else 0
        recall = len(true_positives) / (len(true_positives) + len(false_negatives)) if (len(true_positives) + len(false_negatives)) > 0 else 0
        detection_accuracy = (len(true_positives) / (len(true_positives) + len(false_positives) + len(false_negatives))) * 100
    else:
        sys.stderr.write("Note: No attractions found near the route. Detection metrics set to 0.\n")
    
    # Detailed Detection Metrics
    sys.stderr.write("\n=== Detection Metrics ===\n")
    sys.stderr.write(f"True Positives: {len(true_positives)}\n")
    sys.stderr.write("Attractions correctly detected:\n")
    if true_positives:
        for name in true_positives:
            sys.stderr.write(f"  - {name}\n")
    else:
        sys.stderr.write("  (none)\n")
    
    sys.stderr.write(f"\nFalse Positives: {len(false_positives)}\n")
    sys.stderr.write("Attractions incorrectly detected as nearby:\n")
    if false_positives:
        for name in false_positives:
            sys.stderr.write(f"  - {name}\n")
    else:
        sys.stderr.write("  (none)\n")
    
    sys.stderr.write(f"\nFalse Negatives: {len(false_negatives)}\n")
    sys.stderr.write("Attractions missed:\n")
    if false_negatives:
        for name in false_negatives:
            sys.stderr.write(f"  - {name}\n")
    else:
        sys.stderr.write("  (none)\n")
    
    sys.stderr.write(f"\nPrecision: {precision:.3f}\n")
    sys.stderr.write(f"Recall: {recall:.3f}\n")
    sys.stderr.write(f"Detection Accuracy: {detection_accuracy:.2f}%\n")
    
    # Step 10: Generate HTML Maps
    CLUSTER_COLOR = 'blue'
    segment_colors = [
        'red', 'blue', 'green', 'purple', 'orange', 'cyan', 'darkred',
        'darkblue', 'darkgreen', 'cadetblue', 'pink', 'lightblue'
    ]
    
    # Map 1: All Tourist Locations
    try:
        df_all = pd.read_csv(get_file_path("tourist_attractions_predicted.csv"))
        df_all["image_urls"] = df_all["image_urls"].apply(safe_eval_list)
    except Exception as e:
        sys.stderr.write(f"Error reading tourist_attractions_predicted.csv: {e}\n")
        return {"error": f"Failed to read predicted attractions CSV: {str(e)}"}
    
    map_all = folium.Map(location=[7.8731, 80.7718], zoom_start=8)
    for _, row in df_all.iterrows():
        cluster_id = int(row['cluster'])
        relevance = "Relevant" if row['predicted_relevant'] == 1 else "Not Relevant"
        color = 'green' if row['predicted_relevant'] == 1 else CLUSTER_COLOR
        # Include image in popup if available (only for database entries)
        image_html = ""
        if row['image_urls'] and row['source'] == "database":
            for img_url in row['image_urls'][:1]:  # Show only the first image
                image_html += f'<img src="{img_url}" width="100" height="100"><br>'
        folium.Marker(
            location=[row['latitude'], row['longitude']],
            popup=f"{row['name']} (Cluster: {cluster_id})<br>{row['description']}<br>{image_html}Relevance: {relevance}",
            icon=folium.Icon(color=color, icon='info-sign')
        ).add_to(map_all)
    
    legend_html_all = '''
    <div style="position: fixed; bottom: 50px; left: 50px; z-index: 1000; padding: 10px; background-color: white; border: 2px solid black; border-radius: 5px;">
      <h4>Point Legend</h4>
      <p><i class="fa fa-circle" style="color:blue"></i> Blue Points: Not Relevant Attractions</p>
      <p><i class="fa fa-circle" style="color:green"></i> Green Points: Relevant Attractions</p>
    </div>
    '''
    map_all.get_root().html.add_child(folium.Element(legend_html_all))
    try:
        map_all.save(get_file_path("all_tourist_locations_map.html"))
        generated_files.append("all_tourist_locations_map.html")
    except Exception as e:
        sys.stderr.write(f"Error saving all_tourist_locations_map.html: {e}\n")
    
    # Map 2: Nearby Attractions
    midpoint_lat = (start_lat + end_lat) / 2
    midpoint_lon = (start_lon + end_lon) / 2
    map_nearby = folium.Map(location=[midpoint_lat, midpoint_lon], zoom_start=10)
    folium.PolyLine(route_coords, color="blue", weight=2.5, opacity=1).add_to(map_nearby)
    
    segment_points = []
    current_segment = [route_coords[0]]
    cumulative_distance = 0
    segment_id = 0
    for i in range(1, len(route_coords)):
        dist = haversine(route_coords[i-1], route_coords[i], unit=Unit.KILOMETERS)
        cumulative_distance += dist
        current_segment.append(route_coords[i])
        if cumulative_distance >= 2:
            segment_points.append({
                "segment_id": segment_id,
                "points": current_segment,
                "midpoint": current_segment[len(current_segment)//2]
            })
            segment_id += 1
            current_segment = [route_coords[i]]
            cumulative_distance = 0
    if current_segment:
        segment_points.append({
            "segment_id": segment_id,
            "points": current_segment,
            "midpoint": current_segment[len(current_segment)//2]
        })
    
    if not nearby_df.empty:
        nearby_df['segment_id'] = -1
        for idx, row in nearby_df.iterrows():
            spot_coord = (row['latitude'], row['longitude'])
            closest_segment_id = -1
            min_distance_to_segment = float('inf')
            for segment in segment_points:
                segment_midpoint = segment['midpoint']
                distance = haversine(segment_midpoint, spot_coord, unit=Unit.KILOMETERS)
                if distance < min_distance_to_segment:
                    min_distance_to_segment = distance
                    closest_segment_id = segment['segment_id']
            nearby_df.at[idx, 'segment_id'] = closest_segment_id
        
        grouped_by_segment = nearby_df.groupby('segment_id')
        for segment_id, group in grouped_by_segment:
            if segment_id == -1:
                continue
            centroid_lat = group['latitude'].mean()
            centroid_lon = group['longitude'].mean()
            centroid = (centroid_lat, centroid_lon)
            max_distance = 0
            for _, row in group.iterrows():
                point = (row['latitude'], row['longitude'])
                distance = haversine(centroid, point, unit=Unit.KILOMETERS)
                if distance > max_distance:
                    max_distance = distance
            radius_meters = max(max_distance * 1000, 500)
            color = segment_colors[segment_id % len(segment_colors)]
            folium.Circle(
                location=[centroid_lat, centroid_lon],
                radius=radius_meters,
                color=color,
                fill=True,
                fill_color=color,
                fill_opacity=0.2,
                popup=f"Segment {segment_id} (Centroid)"
            ).add_to(map_nearby)
            folium.Marker(
                location=[centroid_lat, centroid_lon],
                popup=f"Segment {segment_id} Centroid",
                icon=folium.DivIcon(html=f'<div style="font-size: 12pt; color: black;">Segment {segment_id}</div>')
            ).add_to(map_nearby)
            for _, row in group.iterrows():
                # Include image in popup if available (only for database entries)
                image_html = ""
                if row['image_urls'] and row['source'] == "database":
                    for img_url in row['image_urls'][:1]:  # Show only the first image
                        image_html += f'<img src="{img_url}" width="100" height="100"><br>'
                folium.Marker(
                    location=[row['latitude'], row['longitude']],
                    popup=f"{row['name']}<br>{row['description']}<br>{image_html}Distance: {row['distance_km']:.2f} km<br>Segment: {segment_id}",
                    icon=folium.Icon(color=CLUSTER_COLOR, icon='info-sign')
                ).add_to(map_nearby)
    
    map_nearby.fit_bounds([[start_lat, start_lon], [end_lat, end_lon]])
    try:
        map_nearby.save(get_file_path("nearby_route_locations_map.html"))
        generated_files.append("nearby_route_locations_map.html")
    except Exception as e:
        sys.stderr.write(f"Error saving nearby_route_locations_map.html: {e}\n")
    
    # Merge clustering and classification into nearby_df
    if not nearby_df.empty:
        nearby_df = nearby_df.merge(
            df[["name", "latitude", "longitude", "cluster", "predicted_relevant"]],
            on=["name", "latitude", "longitude"],
            how="left"
        )
        nearby_df["cluster"] = nearby_df["cluster"].fillna(-1).astype(int)
        nearby_df["predicted_relevant"] = nearby_df["predicted_relevant"].fillna(0).astype(int)
        nearby_df["segment_id"] = nearby_df["segment_id"].fillna(-1).astype(int)
    
    # Prepare JSON output
    attractions = nearby_df.to_dict(orient="records") if not nearby_df.empty else []
    for attr in attractions:
        if pd.notnull(attr["closest_route_point"]):
            attr["closest_route_point"] = list(attr["closest_route_point"])
        else:
            attr["closest_route_point"] = None
        # Ensure image_urls is a proper list of strings
        attr["image_urls"] = safe_eval_list(attr["image_urls"])
    
    route_coordinates = [{"lat": lat, "lon": lon} for lat, lon in route_coords]
    metrics = {
        "silhouette_score": best_silhouette,
        "clustering_accuracy": clustering_accuracy,
        "classifier_accuracy": accuracy,
        "detection_precision": precision,
        "detection_recall": recall,
        "detection_accuracy": detection_accuracy,
        "true_positives": len(true_positives),
        "false_positives": len(false_positives),
        "false_negatives": len(false_negatives)
    }
    
    # Summary of All Metrics (to stderr)
    sys.stderr.write("\n=== Summary of Model Testing Results ===\n")
    sys.stderr.write("1. Data Collection:\n")
    sys.stderr.write(f"   - Google Places Attractions: {len(df_google)}\n")
    sys.stderr.write(f"   - OpenStreetMap Attractions: {len(df_osm)}\n")
    sys.stderr.write(f"   - MongoDB Attractions: {len(df_db)}\n")
    sys.stderr.write(f"   - Combined (after deduplication): {len(df_combined)}\n")
    sys.stderr.write(f"   - Nearby Attractions (within 2 km of route): {len(nearby_df)}\n")
    
    # Log breakdown by source
    if not df_combined.empty:
        source_counts = df_combined["source"].value_counts()
        sys.stderr.write("   Breakdown by Source:\n")
        for source, count in source_counts.items():
            sys.stderr.write(f"     - {source}: {count}\n")
    
    sys.stderr.write("\n2. Clustering (DBSCAN):\n")
    sys.stderr.write(f"   - Number of Clusters: {num_clusters}\n")
    sys.stderr.write(f"   - Noise Points: {noise_points}\n")
    sys.stderr.write(f"   - Silhouette Score: {best_silhouette if best_silhouette is not None else 'N/A (single cluster or all noise)'}\n")
    sys.stderr.write(f"   - Clustering Accuracy: {clustering_accuracy if clustering_accuracy is not None else 'N/A'}%\n")
    
    sys.stderr.write("\n3. Classifier (Random Forest):\n")
    sys.stderr.write(f"   - Accuracy: {accuracy:.3f}\n")
    if len(unique_y_classes) < 2:
        sys.stderr.write(f"   - Precision (Relevant): {classification_metrics['Relevant']['precision']:.3f} (single class)\n")
        sys.stderr.write(f"   - Recall (Relevant): {classification_metrics['Relevant']['recall']:.3f} (single class)\n")
        sys.stderr.write(f"   - F1-Score (Relevant): {classification_metrics['Relevant']['f1-score']:.3f} (single class)\n")
    else:
        precision_relevant = classification_metrics.get("1", {}).get("precision", 0.0)
        recall_relevant = classification_metrics.get("1", {}).get("recall", 0.0)
        f1_relevant = classification_metrics.get("1", {}).get("f1-score", 0.0)
        sys.stderr.write(f"   - Precision (Relevant): {precision_relevant:.3f}\n")
        sys.stderr.write(f"   - Recall (Relevant): {recall_relevant:.3f}\n")
        sys.stderr.write(f"   - F1-Score (Relevant): {f1_relevant:.3f}\n")
    
    sys.stderr.write("\n4. Detection Metrics:\n")
    sys.stderr.write(f"   - True Positives: {len(true_positives)}\n")
    sys.stderr.write(f"   - False Positives: {len(false_positives)}\n")
    sys.stderr.write(f"   - False Negatives: {len(false_negatives)}\n")
    sys.stderr.write(f"   - Precision: {precision:.3f}\n")
    sys.stderr.write(f"   - Recall: {recall:.3f}\n")
    sys.stderr.write(f"Detection Accuracy: {detection_accuracy:.2f}%\n")
    
    sys.stderr.write("\n5. Generated Files:\n")
    for file in generated_files:
        sys.stderr.write(f"   - {file}\n")
    
    return {
        "attractions": attractions,
        "route_coordinates": route_coordinates,
        "metrics": metrics,
        "generated_files": generated_files
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Tourism Clustering Model")
    parser.add_argument("--start_lat", type=float, required=True, help="Start latitude")
    parser.add_argument("--start_lon", type=float, required=True, help="Start longitude")
    parser.add_argument("--end_lat", type=float, required=True, help="End latitude")
    parser.add_argument("--end_lon", type=float, required=True, help="End longitude")
    parser.add_argument("--db_data", type=str, required=True, help="MongoDB data as JSON string")
    args = parser.parse_args()
    
    result = main(args.start_lat, args.start_lon, args.end_lat, args.end_lon, args.db_data)
    print(json.dumps(result, indent=2))