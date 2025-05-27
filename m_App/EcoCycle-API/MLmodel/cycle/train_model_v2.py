import pandas as pd
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from sklearn.preprocessing import MinMaxScaler
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error, median_absolute_error, explained_variance_score
import joblib
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

# --- Configuration ---
MONTHS_TO_TRAIN = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December']
# TRAINING_MONTH_FOR_EVENTS = 'July' # Likely vestigial, comment out or remove if not used before expansion

# --- Load Data ---
print("Loading datasets...")
try:
    try:
        cycling_routes = pd.read_csv("Cycling_Routes_Sri_Lanka.csv", encoding='utf-8')
    except UnicodeDecodeError:
        try:
            cycling_routes = pd.read_csv("Cycling_Routes_Sri_Lanka.csv", encoding='latin-1')
        except UnicodeDecodeError:
            cycling_routes = pd.read_csv("Cycling_Routes_Sri_Lanka.csv", encoding='cp1252')
    cultural_events = pd.read_csv("Sri_Lankan_Cultural_Events.csv")
    destination_reviews = pd.read_csv("Destination_Reviews.csv") # Make sure this filename is correct
    print("Datasets loaded successfully.")
except FileNotFoundError as e:
    print(f"Error loading datasets: {e}")
    exit()

# --- Sentiment Analysis ---
print("Performing sentiment analysis...")
analyzer = SentimentIntensityAnalyzer()
def get_sentiment(text):
    if pd.isna(text): return 0
    return analyzer.polarity_scores(str(text))['compound']

destination_reviews['Sentiment'] = destination_reviews['Review'].apply(get_sentiment)
destination_reviews['District'] = destination_reviews['District'].str.lower().str.strip()
district_sentiment = destination_reviews.groupby('District')['Sentiment'].mean().to_dict()
print("Sentiment analysis complete.")

# --- Feature Engineering for Cycling Routes (Original Data) ---
print("Performing feature engineering on original routes...")
cycling_routes['Districts_List'] = cycling_routes['Districts cover'].apply(
    lambda x: [d.lower().strip() for d in str(x).split(',')]
)
cycling_routes['Avg_Sentiment'] = cycling_routes['Districts_List'].apply(
    lambda districts: sum(district_sentiment.get(d, 0) for d in districts) / len(districts) if districts and len(districts) > 0 else 0
)


scaler = MinMaxScaler()
cycling_routes['Normalized_Distance'] = scaler.fit_transform(cycling_routes[['Total Distance (km)']])

cycling_routes['Terrain Type'] = cycling_routes['Terrain Type'].astype(str).apply(lambda x: x.split(',')[0].strip().capitalize())
terrain_dummies_on_original = pd.get_dummies(cycling_routes['Terrain Type'], prefix='Terrain', dummy_na=False)
cycling_routes = pd.concat([cycling_routes, terrain_dummies_on_original], axis=1)

# --- Expand Data for Months ---
print(f"Expanding data for months: {MONTHS_TO_TRAIN}...")
expanded_routes_list = []
cultural_events['Month_Cleaned'] = cultural_events['Month of the Event'].astype(str).apply(
    lambda x: x.split(',')[0].strip().capitalize() if pd.notna(x) else None
)
city_month_event_counts = cultural_events.groupby(['City', 'Month_Cleaned']).size().to_dict()

for index, route_row in cycling_routes.iterrows():
    for month in MONTHS_TO_TRAIN:
        route_data = route_row.to_dict()
        route_data['Month'] = month
        cities_covered = [c.strip() for c in str(route_data.get('Main Cities Covered', '')).split(',') if c.strip()]
        num_events_this_month = sum(
            city_month_event_counts.get((city, month), 0) for city in cities_covered
        )
        route_data['Num_Events_This_Month'] = num_events_this_month
        expanded_routes_list.append(route_data)

expanded_cycling_routes = pd.DataFrame(expanded_routes_list)

# --- Feature Engineering on Expanded Data ---
print("Performing feature engineering on expanded data...")
global_max_events_for_normalization = expanded_cycling_routes['Num_Events_This_Month'].max()
if global_max_events_for_normalization > 0:
    expanded_cycling_routes['Num_Events_This_Month_Normalized'] = expanded_cycling_routes['Num_Events_This_Month'] / global_max_events_for_normalization
else:
    expanded_cycling_routes['Num_Events_This_Month_Normalized'] = 0
    global_max_events_for_normalization = 1 # Avoid division by zero in prediction if it was 0

month_dummies_on_expanded = pd.get_dummies(expanded_cycling_routes['Month'], prefix='Month')
expanded_cycling_routes = pd.concat([expanded_cycling_routes, month_dummies_on_expanded], axis=1)

expanded_cycling_routes['Attractiveness'] = (
    0.5 * expanded_cycling_routes['Avg_Sentiment'] +
    0.3 * expanded_cycling_routes['Num_Events_This_Month_Normalized'] +
    0.2 * (1 - expanded_cycling_routes['Normalized_Distance'])
)
expanded_cycling_routes['Attractiveness'] = expanded_cycling_routes['Attractiveness'].fillna(0).replace([np.inf, -np.inf], 0)
print("Feature engineering on expanded data complete.")

# --- Prepare Features and Target for Model Training ---
print("Preparing features and target...")
base_features = ['Normalized_Distance', 'Avg_Sentiment', 'Num_Events_This_Month_Normalized']

# Use terrain columns present in the expanded_cycling_routes (derived from terrain_dummies_on_original)
terrain_feature_columns = [col for col in expanded_cycling_routes.columns if col.startswith('Terrain_')]
# Use month columns present in the expanded_cycling_routes
month_feature_columns = [col for col in expanded_cycling_routes.columns if col.startswith('Month_') and col != 'Month_Cleaned' and col != 'Month']


features_for_model = base_features + terrain_feature_columns + month_feature_columns

# Ensure all expected terrain and month columns are present in the final feature list for robustness
all_possible_terrains_frontend = ['Coastal', 'Mountainous', 'Flat', 'Forest', 'Urban', 'Mixed'] # From your frontend
expected_terrain_cols_model = [f'Terrain_{t}' for t in all_possible_terrains_frontend]
expected_month_cols_model = [f'Month_{m}' for m in MONTHS_TO_TRAIN]

final_model_feature_list = base_features + expected_terrain_cols_model + expected_month_cols_model

for col in final_model_feature_list:
    if col not in expanded_cycling_routes.columns:
        print(f"Warning: Feature {col} was expected but missing in expanded_cycling_routes. Adding with 0s for training.")
        expanded_cycling_routes[col] = 0

X = expanded_cycling_routes[final_model_feature_list]
y = expanded_cycling_routes['Attractiveness']
print(f"Features for model ({len(X.columns.tolist())}): {X.columns.tolist()}")


# --- Train-Test Split ---
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# --- Train Model ---
print("Training model...")
model = RandomForestRegressor(n_estimators=100, min_samples_split=5, min_samples_leaf=2, random_state=42)
model.fit(X_train, y_train)
print("Model training complete.")

# --- Evaluate Model ---
print("\n--- Model Evaluation Metrics ---")
y_pred = model.predict(X_test)
mse = mean_squared_error(y_test, y_pred)
rmse = np.sqrt(mse)
r2 = r2_score(y_test, y_pred)
mae = mean_absolute_error(y_test, y_pred)
medae = median_absolute_error(y_test, y_pred)
explained_variance = explained_variance_score(y_test, y_pred)

print(f"Mean Squared Error (MSE): {mse:.4f}")
print(f"Root Mean Squared Error (RMSE): {rmse:.4f}")
print(f"R² Score: {r2:.4f}")
print(f"Mean Absolute Error (MAE): {mae:.4f}")
print(f"Median Absolute Error (MedAE): {medae:.4f}")
print(f"Explained Variance Score: {explained_variance:.4f}")


# --- Model Evaluation Visualizations ---
print("\n--- Model Evaluation Visualizations ---")

# Visualization 1: Actual vs. Predicted Attractiveness (Already in your code)
plt.figure(figsize=(8, 6))
sns.regplot(x=y_test, y=y_pred, scatter_kws={'alpha':0.5})
plt.title('Actual vs. Predicted Attractiveness')
plt.xlabel('Actual Attractiveness')
plt.ylabel('Predicted Attractiveness')
plt.show()

# Visualization 2: Feature Importance 
feature_importances = pd.Series(model.feature_importances_, index=X.columns)
plt.figure(figsize=(10, 6))


top_features_to_plot = feature_importances[~feature_importances.index.str.startswith('Month_')].nlargest(10)
if top_features_to_plot.empty: # Fallback if filtering removes everything
     top_features_to_plot = feature_importances.nlargest(10)

top_features_to_plot.plot(kind='barh')
plt.title('Top Feature Importance (Excluding Month Dummies)')
plt.xlabel('Importance')
plt.ylabel('Features')
plt.show()


# Visualization 3: Residuals vs. Actual
residuals = y_test - y_pred
plt.figure(figsize=(8, 6))
plt.scatter(y_test, residuals, alpha=0.5)
plt.axhline(y=0, color='r', linestyle='--')
plt.title('Residuals vs. Actual Attractiveness')
plt.xlabel('Actual Attractiveness')
plt.ylabel('Residuals (Actual - Predicted)')
plt.grid(True, linestyle='--', alpha=0.6) # Add grid for better readability
plt.show()

# Visualization 4: Distribution of Residuals
plt.figure(figsize=(8, 6))
sns.histplot(residuals, kde=True, bins=30) # bins controls the number of bars
plt.title('Distribution of Residuals')
plt.xlabel('Residuals')
plt.ylabel('Frequency')
plt.grid(True, linestyle='--', alpha=0.6)
plt.show()

# Visualization 5: Residuals vs. Predicted
plt.figure(figsize=(8, 6))
plt.scatter(y_pred, residuals, alpha=0.5)
plt.axhline(y=0, color='r', linestyle='--')
plt.title('Residuals vs. Predicted Attractiveness')
plt.xlabel('Predicted Attractiveness')
plt.ylabel('Residuals (Actual - Predicted)')
plt.grid(True, linestyle='--', alpha=0.6)
plt.show()

# --- Save Model, Scaler, and Processed Data ---
print("Saving artifacts...")
joblib.dump(model, 'cycling_model.joblib')
joblib.dump(scaler, 'distance_scaler.joblib')
joblib.dump(global_max_events_for_normalization, 'max_events_normalizer.joblib') # SAVE THIS
print(f"Saved max_events_normalizer: {global_max_events_for_normalization}")

# Save the original cycling_routes DataFrame with pre-calculated Avg_Sentiment, Normalized_Distance, and its terrain dummies
# This is the base data for predictions before month-specifics are added
cols_to_save_in_processed_routes = ['Route Name', 'Total Distance (km)', 'Normalized_Distance', 'Districts cover', 'Districts_List',
                                     'Main Cities Covered', 'Avg_Sentiment'] + [col for col in cycling_routes.columns if col.startswith('Terrain_')]

# Ensure all expected terrain columns are in cycling_routes before saving
for tc in expected_terrain_cols_model:
    if tc not in cycling_routes.columns:
        cycling_routes[tc] = 0
        if tc not in cols_to_save_in_processed_routes: 
             cols_to_save_in_processed_routes.append(tc)


# Filter to only existing columns to avoid KeyError
actual_cols_to_save = [col for col in cols_to_save_in_processed_routes if col in cycling_routes.columns]
cycling_routes_for_prediction = cycling_routes[actual_cols_to_save].copy()
cycling_routes_for_prediction.to_pickle('processed_cycling_routes.pkl')


cultural_events.to_pickle('processed_cultural_events.pkl') # Save for dynamic event calculation in prediction
joblib.dump(MONTHS_TO_TRAIN, 'months_for_dummies.joblib')
joblib.dump(all_possible_terrains_frontend, 'terrains_for_dummies.joblib')
joblib.dump(final_model_feature_list, 'model_features_ordered.joblib')


print("Artifacts saved: cycling_model.joblib, distance_scaler.joblib, max_events_normalizer.joblib, processed_cycling_routes.pkl, processed_cultural_events.pkl, months_for_dummies.joblib, terrains_for_dummies.joblib, model_features_ordered.joblib")
print("Training script finished.")