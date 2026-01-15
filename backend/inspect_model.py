import joblib

try:
    model = joblib.load("votre_modele_rf.pkl")
    print("📦 Type du modèle:", type(model).__name__)
    print("🌲 Nombre d'arbres:", len(model.estimators_))
    print("📊 Features attendues:", model.n_features_in_)
    print("🏷️ Classes:", model.classes_)
except FileNotFoundError:
    print("❌ Modèle non trouvé. Exécutez d'abord generate_model.py ou train_model.py")
except Exception as e:
    print(f"❌ Erreur: {e}")
