import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
import joblib

# Step 1: Load the dataset
data = pd.read_csv('Files/synthetic_plyometric_data.csv')

# Step 2: Add 'recommended_plan' using rule-based logic
def rule_based_recommendation(row):
    if row['fatigue_level'] > 7:
        return "Light recovery workout"
    elif row['jump_height_cm'] > 50:
        return "High-intensity plyometric workout"
    else:
        return "Moderate plyometric workout"

data['recommended_plan'] = data.apply(rule_based_recommendation, axis=1)

# Step 3: Select features and labels
X = data[['jump_height_cm', 'fatigue_level', 'ground_contact_time_ms']]
y = data['recommended_plan']

# Step 4: Encode labels
label_encoder = LabelEncoder()
y_encoded = label_encoder.fit_transform(y)

# Step 5: Split data
X_train, X_test, y_train, y_test = train_test_split(
    X, y_encoded, test_size=0.2, random_state=42
)

# Step 6: Train model
model = RandomForestClassifier()
model.fit(X_train, y_train)

# Step 7: Evaluate
y_pred = model.predict(X_test)
print("Accuracy:", accuracy_score(y_test, y_pred))
print(classification_report(y_test, y_pred, target_names=label_encoder.classes_))

# Step 8: Save model
joblib.dump(model, 'model.pkl')
joblib.dump(label_encoder, 'label_encoder.pkl')
print("Model saved successfully.")
