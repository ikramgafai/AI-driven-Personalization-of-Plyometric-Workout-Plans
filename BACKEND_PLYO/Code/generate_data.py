import pandas as pd
import numpy as np

# For reproducibility
np.random.seed(42)

# Number of data rows to generate
n = 500

# Generate data
data = pd.DataFrame({
    'athlete_id': np.random.randint(1, 10, n),
    'jump_height_cm': np.random.normal(45, 5, n).round(2),
    'fatigue_level': np.random.randint(1, 10, n),
    'ground_contact_time_ms': np.random.normal(250, 20, n).round(2),
    'date': pd.date_range(start='2023-01-01', periods=n, freq='D'),
    'workout_type': np.random.choice(['box jumps', 'depth jumps', 'split jumps'], n)
})

# Save to CSV
data.to_csv('synthetic_plyometric_data.csv', index=False)

print("Synthetic dataset generated successfully")
