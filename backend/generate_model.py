import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier

# Génération d'un modèle Random Forest simple pour les tests
X = np.random.rand(100, 5)
y = np.random.randint(0, 2, 100)

rf_model = RandomForestClassifier(n_estimators=10, random_state=42)
rf_model.fit(X, y)

joblib.dump(rf_model, "votre_modele_rf.pkl")
print("✅ Modèle sauvegardé: votre_modele_rf.pkl")
