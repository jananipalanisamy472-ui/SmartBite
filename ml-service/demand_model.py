"""
SmartBite Future ML Demand Prediction Starter
---------------------------------------------
Currently, SmartBite's backend uses transparent statistical estimates
(recency-weighted moving average + confirmed bookings). Once your campus has
sufficient historical meal records exported from MongoDB (`foodwasterecords`),
use this starter script to train and evaluate a scikit-learn RandomForestRegressor.

Usage:
  pip install -r requirements.txt
  python demand_model.py
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

MEAL_MAP = {"Breakfast": 0, "Lunch": 1, "Snacks": 2, "Dinner": 3}


def train_and_evaluate(df: pd.DataFrame):
    df = df.copy()
    df["meal_code"] = df["mealType"].map(MEAL_MAP)
    df["day_of_week"] = pd.to_datetime(df["date"]).dt.dayofweek
    df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)

    features = ["meal_code", "day_of_week", "is_weekend", "bookedCount"]
    target = "collectedQuantity"

    X_train, X_test, y_train, y_test = train_test_split(
        df[features], df[target], test_size=0.2, random_state=42
    )

    model = RandomForestRegressor(n_estimators=150, random_state=42)
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    print(f"Trained RandomForestRegressor | Validation MAE: {mae:.1f} meals")
    return model


if __name__ == "__main__":
    # Placeholder demo dataset schema matching MongoDB FoodWasteRecords
    print(
        "Starter ready. Export MongoDB `foodwasterecords` as CSV/JSON and pass it "
        "to `train_and_evaluate(df)` to replace the statistical estimator."
    )
    rng = np.random.default_rng(7)
    rows = []
    for day in pd.date_range("2026-10-01", periods=60):
        for meal, base in [("Breakfast", 600), ("Lunch", 900), ("Snacks", 450), ("Dinner", 820)]:
            booked = int(base + rng.normal(0, 35) - (80 if day.dayofweek >= 5 else 0))
            collected = max(100, int(booked * rng.uniform(0.88, 0.98)))
            rows.append({"date": day, "mealType": meal, "bookedCount": booked, "collectedQuantity": collected})
    train_and_evaluate(pd.DataFrame(rows))
