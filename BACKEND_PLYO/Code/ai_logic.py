import pandas as pd
data = pd.read_csv('Files/synthetic_plyometric_data.csv')
def rule_based_recommendation(row):
    if row['fatigue_level'] > 7:
        return "Light recovery workout"
    elif row['jump_height_cm'] > 50:
        return "High-intensity plyometric workout"
    else:
        return "Moderate plyometric workout"

# Apply the function to your data
data['recommended_plan'] = data.apply(rule_based_recommendation, axis=1)

# Print first few rows to check
print(data[['athlete_id', 'jump_height_cm', 'fatigue_level', 'recommended_plan']].head())
