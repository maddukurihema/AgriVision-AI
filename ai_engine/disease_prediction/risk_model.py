"""Reference XGBoost disease risk model template requiring field-labelled incidence data."""

from dataclasses import dataclass


@dataclass
class WeatherRiskFeatures:
    temperature_c: float
    relative_humidity_pct: float
    rainfall_mm: float
    crop_type: str
    growth_stage: str


def train_risk_classifier(features_df, labels_series):
    """Train an XGBoost binary/multiclass risk model on labelled seasonal scouting records."""
    from sklearn.model_selection import StratifiedKFold, cross_val_score
    from xgboost import XGBClassifier

    clf = XGBClassifier(
        n_estimators=200,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.85,
        colsample_bytree=0.85,
        eval_metric="logloss",
        random_state=42,
    )
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    scores = cross_val_score(clf, features_df, labels_series, cv=cv, scoring="roc_auc")
    clf.fit(features_df, labels_series)
    return clf, float(scores.mean())
