import asyncio
import joblib
import numpy as np
from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Body, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# --- 1. CONFIGURATION DE LA BASE DE DONNÉES ---
# Use absolute path for database file in the backend directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_URL = f"sqlite:///{os.path.join(BASE_DIR, 'fraude_detection.db')}"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class TransactionDB(Base):
    __tablename__ = "transactions"
    id = Column(String, primary_key=True, index=True)
    amount = Column(Float)
    score = Column(Integer)
    time = Column(String)
    status = Column(String, default="PENDING")

Base.metadata.create_all(bind=engine)

# --- 2. INITIALISATION ---
app = FastAPI(title="Sentinel Fraud API - INPT SOC")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the model from the backend directory
MODEL_PATH = os.path.join(BASE_DIR, "votre_modele_rf.pkl")
try:
    rf_model = joblib.load(MODEL_PATH)
    print("✅ Modèle IA chargé avec succès.")
except Exception as e:
    print(f"⚠️ Mode Dégradé : Modèle IA non trouvé ({e})")
    rf_model = None

# --- 3. ENDPOINTS API ---

@app.get("/transactions")
def get_history():
    db = SessionLocal()
    transactions = db.query(TransactionDB).order_by(TransactionDB.time.desc()).limit(50).all()
    db.close()
    return transactions

@app.post("/update_status/{tx_id}")
async def update_tx_status(tx_id: str, payload: dict = Body(...)):
    db = SessionLocal()
    try:
        # On cherche la transaction
        db_tx = db.query(TransactionDB).filter(TransactionDB.id == tx_id).first()
        if not db_tx:
            raise HTTPException(status_code=404, detail="Transaction non trouvée")
        
        # Mise à jour
        new_status = payload.get("status")
        db_tx.status = new_status
        db.commit()
        
        # IMPORTANT : On refresh AVANT de fermer la session pour éviter DetachedInstanceError
        db.refresh(db_tx)
        print(f"✅ TX {tx_id} passée en {new_status}")
        return {"status": "success", "tx_id": tx_id, "new_status": new_status}
    except Exception as e:
        db.rollback()
        print(f"❌ Erreur Update: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

# --- 4. WEBSOCKET ---

@app.websocket("/ws/transactions")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("🚀 Nouveau client connecté")
    
    try:
        while True:
            db = SessionLocal() # Nouvelle session par itération pour éviter les conflits
            try:
                feature_vector = np.random.rand(1, 5)
                
                if rf_model:
                    prediction_proba = rf_model.predict_proba(feature_vector)[0][1]
                    score_ia = int(float(prediction_proba) * 100)
                else:
                    score_ia = np.random.randint(0, 100)

                # Sécurité : On s'assure que l'ID est vraiment unique
                tx_id = f"TX-{np.random.randint(100000, 999999)}"
                
                tx_data = {
                    "id": tx_id,
                    "amount": round(float(np.random.uniform(10.0, 5000.0)), 2),
                    "score": score_ia,
                    "time": datetime.now().strftime("%H:%M:%S"),
                    "status": "PENDING"
                }

                # Sauvegarde avec gestion d'erreur UNIQUE
                new_record = TransactionDB(**tx_data)
                db.add(new_record)
                db.commit()
                
                await websocket.send_json(tx_data)
            except Exception as e:
                db.rollback()
                print(f"⚠️ Saut d'itération (ID déjà existant ou erreur): {e}")
            finally:
                db.close()
            
            await asyncio.sleep(2)
            
    except WebSocketDisconnect:
        print("ℹ️ Client déconnecté")
