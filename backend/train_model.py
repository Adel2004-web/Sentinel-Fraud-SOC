import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import joblib

# Génération de données synthétiques pour l'entraînement
np.random.seed(42)
n_samples = 1000

# Features: amount, time_of_day, merchant_category, location_distance, transaction_frequency
X = np.column_stack([
    np.random.uniform(10, 5000, n_samples),      # amount
    np.random.uniform(0, 24, n_samples),          # time_of_day
    np.random.randint(0, 10, n_samples),          # merchant_category
    np.random.uniform(0, 100, n_samples),         # location_distance
    np.random.uniform(0, 50, n_samples)           # transaction_frequency
])

# Label: 1 = fraude, 0 = légitime (environ 10% de fraudes)
y = (np.random.rand(n_samples) < 0.1).astype(int)

# Split des données
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Entraînement du modèle
model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
model.fit(X_train, y_train)

# Évaluation
y_pred = model.predict(X_test)
print("📊 Rapport de Classification:")
print(classification_report(y_test, y_pred))

# Sauvegarde
joblib.dump(model, "votre_modele_rf.pkl")
print("✅ Modèle entraîné et sauvegardé: votre_modele_rf.pkl")
