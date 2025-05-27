# app.py (Python ML Service)
from flask import Flask, request, jsonify
import pandas as pd
import joblib
import numpy as np
import os

app = Flask(__name__)

# --- Load artifacts ONCE at startup ---
MODEL_DIR = '.' # Or specify path to your model files
try:
    model = joblib.load(os.path.join(MODEL_DIR, 'cycling_model.joblib'))
    # scaler = joblib.load(os.path.join(MODEL_DIR, 'distance_scaler.joblib')) # Not directly used in get_recommendations but good to have if needed elsewhere
    all_routes_df = pd.read_pickle(os.path.join(MODEL_DIR, 'processed_cycling_routes.pkl'))
    cultural_events_df = pd.read_pickle(os.path.join(MODEL_DIR, 'processed_cultural_events.pkl'))
    global_max_events_for_normalization = joblib.load(os.path.join(MODEL_DIR, 'max_events_normalizer.joblib'))
    MONTHS_FOR_DUMMIES = joblib.load(os.path.join(MODEL_DIR, 'months_for_dummies.joblib'))
    TERRAINS_FOR_DUMMIES = joblib.load(os.path.join(MODEL_DIR, 'terrains_for_dummies.joblib'))
    MODEL_FEATURES_ORDERED = joblib.load(os.path.join(MODEL_DIR, 'model_features_ordered.joblib'))
    print("ML artifacts loaded successfully.")

    # Prepare cultural event counts for quick lookup (from recommend_routes_v2.py)
    cultural_events_df['Month_Cleaned'] = cultural_events_df['Month of the Event'].astype(str).apply(
        lambda x: x.split(',')[0].strip().capitalize() if pd.notna(x) else None
    )
    city_month_event_counts_pred = cultural_events_df.groupby(['City', 'Month_Cleaned']).size().to_dict()
    print("City month event counts prepared.")

except FileNotFoundError as e:
    print(f"Error loading ML artifacts: {e}")
    # You might want to exit or handle this more gracefully
    model = None # Mark as not loaded
    all_routes_df = None
    cultural_events_df = None
    global_max_events_for_normalization = 1  # Prevent division by zero
    MONTHS_FOR_DUMMIES = []
    TERRAINS_FOR_DUMMIES = []
    MODEL_FEATURES_ORDERED = []
    city_month_event_counts_pred = {}


# --- Your get_recommendations function (copied and adapted from recommend_routes_v2.py) ---
def get_recommendations_for_api(preferred_terrain_type: str,
                            preferred_distance_km: float,
                            month_of_travel: str,
                            top_n: int = 5,
                            distance_weight: float = 0.4,
                            base_score_weight: float = 0.6):
    if not model or not all_routes_df is not None: # Check if model loaded
        return pd.DataFrame()  # Return empty DataFrame instead of error dict

    candidate_routes_pred = all_routes_df.copy()

    terrain_col_name_filter = f'Terrain_{preferred_terrain_type.capitalize()}'
    if terrain_col_name_filter in candidate_routes_pred.columns:
        candidate_routes_pred = candidate_routes_pred[candidate_routes_pred[terrain_col_name_filter] == 1]
    else:
        if preferred_terrain_type.capitalize() in TERRAINS_FOR_DUMMIES:
            return pd.DataFrame() # No routes for this specific terrain
        # else: consider all terrains or handle error

    if candidate_routes_pred.empty:
        return pd.DataFrame()

    X_pred_final = pd.DataFrame(index=candidate_routes_pred.index, columns=MODEL_FEATURES_ORDERED)
    raw_event_counts_for_output = [0] * len(candidate_routes_pred)

    for i, (idx, route_row) in enumerate(candidate_routes_pred.iterrows()):
        if 'Normalized_Distance' in MODEL_FEATURES_ORDERED:
            X_pred_final.loc[idx, 'Normalized_Distance'] = route_row['Normalized_Distance']
        if 'Avg_Sentiment' in MODEL_FEATURES_ORDERED:
            X_pred_final.loc[idx, 'Avg_Sentiment'] = route_row['Avg_Sentiment']

        if 'Num_Events_This_Month_Normalized' in MODEL_FEATURES_ORDERED:
            cities_covered = [c.strip() for c in str(route_row.get('Main Cities Covered', '')).split(',') if c.strip()]
            num_events_this_month = sum(
                city_month_event_counts_pred.get((city, month_of_travel.capitalize()), 0) for city in cities_covered
            )
            raw_event_counts_for_output[i] = num_events_this_month

            if global_max_events_for_normalization > 0:
                X_pred_final.loc[idx, 'Num_Events_This_Month_Normalized'] = num_events_this_month / global_max_events_for_normalization
            else:
                X_pred_final.loc[idx, 'Num_Events_This_Month_Normalized'] = 0
        
        for terrain_col_name in [col for col in MODEL_FEATURES_ORDERED if col.startswith('Terrain_')]:
            X_pred_final.loc[idx, terrain_col_name] = route_row.get(terrain_col_name, 0)

        for month_col_name in [col for col in MODEL_FEATURES_ORDERED if col.startswith('Month_')]:
            expected_month_in_col_name = month_col_name.split('_')[1]
            if expected_month_in_col_name.lower() == month_of_travel.lower():
                X_pred_final.loc[idx, month_col_name] = 1
            else:
                X_pred_final.loc[idx, month_col_name] = 0
    
    X_pred_final = X_pred_final.fillna(0).astype(float)

    if X_pred_final.empty:
        return pd.DataFrame()

    base_attractiveness_predictions = model.predict(X_pred_final)
    candidate_routes_pred['Base_Attractiveness_Pred'] = base_attractiveness_predictions
    
    # Always initialize with raw event counts (fixed logic)
    candidate_routes_pred['Events_In_Chosen_Month'] = raw_event_counts_for_output

    sigma = preferred_distance_km * 0.25
    if sigma == 0: sigma = 5
    candidate_routes_pred['Distance_Fitness'] = np.exp(
        -((candidate_routes_pred['Total Distance (km)'] - preferred_distance_km)**2) / (2 * sigma**2)
    )

    min_base_score = candidate_routes_pred['Base_Attractiveness_Pred'].min()
    max_base_score = candidate_routes_pred['Base_Attractiveness_Pred'].max()
    if max_base_score > min_base_score:
        candidate_routes_pred['Base_Attractiveness_Normalized'] = \
            (candidate_routes_pred['Base_Attractiveness_Pred'] - min_base_score) / (max_base_score - min_base_score)
    else:
        candidate_routes_pred['Base_Attractiveness_Normalized'] = 0.5

    candidate_routes_pred['Final_Score'] = (
        base_score_weight * candidate_routes_pred['Base_Attractiveness_Normalized'] +
        distance_weight * candidate_routes_pred['Distance_Fitness']
    )
    
    recommended_routes = candidate_routes_pred.sort_values(by='Final_Score', ascending=False).head(top_n)
    output_cols = ['Route Name', 'Total Distance (km)', 'Districts cover', 'Avg_Sentiment',
                   'Events_In_Chosen_Month', 'Distance_Fitness', 'Base_Attractiveness_Normalized', 'Final_Score']
    final_output_cols = [col for col in output_cols if col in recommended_routes.columns]
    return recommended_routes[final_output_cols]


@app.route('/predict', methods=['POST'])
def predict():
    if not model:
        return jsonify({"error": "Model is not available"}), 503 # Service Unavailable

    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    terrain = data.get('terrain')
    distance = data.get('distance')
    month = data.get('month')

    if not all([terrain, isinstance(distance, (int, float)), month]):
        return jsonify({"error": "Missing or invalid parameters: terrain, distance (number), month are required"}), 400

    try:
        recommendations_df = get_recommendations_for_api(
            preferred_terrain_type=terrain,
            preferred_distance_km=float(distance),
            month_of_travel=month
        )
        if recommendations_df.empty:
            return jsonify({"message": "No recommendations found for your criteria", "recommendations": []}), 200
        
        # Convert DataFrame to list of dicts for JSON response
        recommendations_list = recommendations_df.to_dict(orient='records')
        return jsonify({"recommendations": recommendations_list}), 200
    except Exception as e:
        app.logger.error(f"Error during prediction: {e}") # Log the error server-side
        return jsonify({"error": "An error occurred during prediction", "details": str(e)}), 500

if __name__ == '__main__':
    # For development: app.run(debug=True, host='0.0.0.0', port=5000)
    # For production, use a proper WSGI server like Gunicorn
    app.run(host='0.0.0.0', port=5001)