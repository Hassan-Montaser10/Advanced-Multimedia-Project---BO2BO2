"""Backend analysis, simple eye-image validation, and Donut Chart generation for Buobuo."""

from __future__ import annotations

import math
import uuid
from pathlib import Path

import cv2
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

BACKEND_DIR = Path(__file__).resolve().parent
OUTPUTS_DIR = BACKEND_DIR / "Outputs"
REF_DATA_PATH = OUTPUTS_DIR / "reference_data.csv"
NORMAL_REF_DIR = OUTPUTS_DIR / "Normal_References"
VIS_OUT_DIR = OUTPUTS_DIR / "Member2_Visualizations"

EXCLUDED_COLS = {"width", "height", "channels", "file_size_kb", "md5"}

LEVEL_TO_FRONTEND = {
    "level_1": "normal",
    "level_2": "mild",
    "level_3": "elevated",
    "level_4": "urgent",
}

FRONTEND_LEVEL_ORDER = ("normal", "mild", "elevated", "urgent")
LEVEL_META = {
    "normal": {"label": "Normal", "color": "#16a34a"},
    "mild": {"label": "Mild", "color": "#ca8a04"},
    "elevated": {"label": "Elevated", "color": "#ea580c"},
    "urgent": {"label": "Urgent", "color": "#dc2626"},
}
LEVEL_CENTERS = {
    "normal": 0.5,
    "mild": 1.5,
    "elevated": 2.5,
    "urgent": 3.5,
}


def load_baseline() -> tuple[list[str], pd.DataFrame]:
    """Load reference_data.csv and compute baseline_stats from the Normal class."""
    if not REF_DATA_PATH.exists():
        raise FileNotFoundError(f"Reference CSV not found: {REF_DATA_PATH}")

    ref_df = pd.read_csv(REF_DATA_PATH)
    numeric_cols = [
        col
        for col in ref_df.select_dtypes(include=[np.number]).columns
        if col.lower() not in EXCLUDED_COLS
    ]
    if not numeric_cols:
        numeric_cols = list(ref_df.select_dtypes(include=[np.number]).columns)

    class_col = next(
        (
            col
            for col in ref_df.columns
            if col.strip().lower() in {"class", "label", "category", "class_name", "folder"}
        ),
        None,
    )

    if class_col is not None:
        normal_mask = ref_df[class_col].astype(str).str.strip().str.lower() == "normal"
        baseline_df = ref_df[normal_mask] if normal_mask.any() else ref_df
    else:
        baseline_df = ref_df

    baseline_stats = pd.DataFrame(
        {
            "mean": baseline_df[numeric_cols].mean(),
            "std": baseline_df[numeric_cols].std().replace(0, 1e-6),
            "median": baseline_df[numeric_cols].median(),
            "min": baseline_df[numeric_cols].min(),
            "max": baseline_df[numeric_cols].max(),
        }
    )
    return numeric_cols, baseline_stats


def validate_eye_image(bgr: np.ndarray) -> None:
    """Simple OpenCV check rejecting non-eye images (solid, noise, synthetic graphics, objects without pupil/iris)."""
    if bgr is None or bgr.size == 0:
        raise ValueError("تعذّر قراءة الصورة المرفوعة.")

    h, w = bgr.shape[:2]
    if min(h, w) < 32:
        raise ValueError("الصورة صغيرة جدًا. يرجى رفع صورة عين واضحة.")

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    if float(np.std(gray)) < 12.0:
        raise ValueError("الصورة المرفوعة لا تحتوي على عين واضحة. يرجى رفع صورة عين.")

    g128 = cv2.resize(gray, (128, 128))
    blur = cv2.GaussianBlur(g128, (5, 5), 0)

    gx = cv2.Sobel(g128, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(g128, cv2.CV_32F, 0, 1, ksize=3)
    grad_mag = np.sqrt(gx * gx + gy * gy)
    if float(np.mean(grad_mag < 3.0)) > 0.65:
        raise ValueError("الصورة المرفوعة تبدو كرسم أو لقطة شاشة وليست صورة عين.")

    edges = cv2.Canny(blur, 50, 150)
    edge_ratio = float(np.mean(edges > 0))
    if edge_ratio > 0.22:
        raise ValueError("الصورة المرفوعة لا تبدو كصورة عين واضحة.")

    # Check for a darker circular pupil/iris surrounded by brighter sclera/eyelid
    circles = cv2.HoughCircles(
        blur,
        cv2.HOUGH_GRADIENT,
        dp=1.2,
        minDist=24,
        param1=80,
        param2=24,
        minRadius=8,
        maxRadius=52,
    )
    dark_circle_ok = False
    if circles is not None:
        yy, xx = np.ogrid[:128, :128]
        for cx, cy, r in np.round(circles[0]).astype(int)[:8]:
            dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
            inner = blur[dist <= max(3, r * 0.55)]
            ring = blur[(dist >= r * 1.05) & (dist <= r * 1.75)]
            if inner.size > 0 and ring.size > 0:
                if float(np.mean(ring)) - float(np.mean(inner)) >= 12.0:
                    dark_circle_ok = True
                    break

    center_patch = blur[28:100, 28:100]
    dark_core = float(np.percentile(center_patch, 15))
    bright_area = float(np.percentile(blur, 82))
    core_contrast_ok = (bright_area - dark_core) >= 35.0 and dark_core <= 135.0

    if not (dark_circle_ok or core_contrast_ok):
        raise ValueError("لم يتم التعرف على عين في الصورة. يرجى رفع صورة واضحة للعين.")


def extract_image_metrics_from_bgr(bgr: np.ndarray, metrics: list[str]) -> dict[str, float]:
    """Compute Brightness, Contrast, and Laplacian Sharpness matching reference_data.csv."""
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray))
    contrast = float(np.std(gray))
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    computed = {
        "brightness": brightness,
        "contrast": contrast,
        "sharpness": sharpness,
    }
    return {col: computed.get(col.lower(), brightness) for col in metrics}


def score_to_distribution(overall_score: float, frontend_level: str) -> dict[str, float]:
    """Convert deviation score into 4-level percentages summing to 100.0."""
    sigma = 0.65
    weights = {
        lvl: math.exp(-((overall_score - center) ** 2) / (2 * sigma ** 2))
        for lvl, center in LEVEL_CENTERS.items()
    }
    total = sum(weights.values()) or 1.0
    raw = {lvl: (weights[lvl] / total) * 100.0 for lvl in FRONTEND_LEVEL_ORDER}
    dist = {lvl: round(raw[lvl], 1) for lvl in FRONTEND_LEVEL_ORDER}
    diff = round(100.0 - sum(dist.values()), 1)
    if diff != 0:
        dist[frontend_level] = round(dist[frontend_level] + diff, 1)
    return dist


def save_donut_chart(
    distribution: dict[str, float],
    output_path: Path,
    title: str,
    subtitle: str | None = None,
) -> Path:
    """Render and save a Donut Chart PNG into Outputs/Member2_Visualizations."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    values = [max(0.0, float(distribution.get(lvl, 0.0))) for lvl in FRONTEND_LEVEL_ORDER]
    colors = [LEVEL_META[lvl]["color"] for lvl in FRONTEND_LEVEL_ORDER]
    labels = [f"{LEVEL_META[lvl]['label']} ({distribution.get(lvl, 0.0):.1f}%)" for lvl in FRONTEND_LEVEL_ORDER]

    fig, ax = plt.subplots(figsize=(6.2, 3.4), dpi=160)
    fig.patch.set_facecolor("#ffffff")
    ax.set_facecolor("#ffffff")

    wedges, _ = ax.pie(
        values,
        colors=colors,
        startangle=90,
        counterclock=False,
        wedgeprops={"width": 0.42, "edgecolor": "#ffffff", "linewidth": 2},
    )

    top_lvl = max(FRONTEND_LEVEL_ORDER, key=lambda k: distribution.get(k, 0.0))
    ax.text(
        0,
        0.05,
        f"{distribution.get(top_lvl, 0.0):.1f}%",
        ha="center",
        va="center",
        fontsize=15,
        fontweight="bold",
        color="#0f1f33",
    )
    ax.text(
        0,
        -0.15,
        LEVEL_META[top_lvl]["label"],
        ha="center",
        va="center",
        fontsize=9.5,
        color="#475569",
    )
    ax.legend(
        wedges,
        labels,
        loc="center left",
        bbox_to_anchor=(0.95, 0.5),
        frameon=False,
        fontsize=9.5,
        labelcolor="#334155",
    )

    ax.set_title(
        f"{title}\n{subtitle}" if subtitle else title,
        fontsize=11.5,
        fontweight="bold",
        color="#0f1f33",
        pad=10,
    )
    ax.axis("equal")
    plt.tight_layout()
    plt.savefig(output_path, dpi=160, bbox_inches="tight", facecolor="#ffffff")
    plt.close(fig)
    return output_path


def _compare_bgr_to_baseline(bgr: np.ndarray) -> tuple[str, str, float, dict[str, float], list[dict]]:
    numeric_cols, baseline_stats = load_baseline()
    img_metrics = extract_image_metrics_from_bgr(bgr, numeric_cols)

    rows = []
    z_scores = []
    for col in numeric_cols:
        val = img_metrics[col]
        mean_val = float(baseline_stats.loc[col, "mean"])
        std_val = float(baseline_stats.loc[col, "std"])
        z = abs(val - mean_val) / std_val
        z_scores.append(z)
        rows.append(
            {
                "metric": col,
                "input_value": round(val, 4),
                "baseline_mean": round(mean_val, 4),
                "baseline_std": round(std_val, 4),
                "abs_z_score": round(z, 4),
            }
        )

    overall_score = float(np.mean(z_scores)) if z_scores else 0.0

    if overall_score <= 1.0:
        raw_level, state_label = "level_1", "طبيعي"
    elif overall_score <= 2.0:
        raw_level, state_label = "level_2", "أبعد من الطبيعي بشوية"
    elif overall_score <= 3.0:
        raw_level, state_label = "level_3", "جاية ناحية الخطر"
    else:
        raw_level, state_label = "level_4", "خطر"

    frontend_level = LEVEL_TO_FRONTEND[raw_level]
    distribution = score_to_distribution(overall_score, frontend_level)
    return frontend_level, raw_level, state_label, overall_score, distribution, rows


def analyze_eye_bytes(image_bytes: bytes, save_chart: bool = True) -> dict:
    """Validate eye image, run analysis, generate Donut Chart PNG, and return frontend JSON."""
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError("تعذّر قراءة الصورة المرفوعة.")

    validate_eye_image(bgr)
    frontend_level, raw_level, state_label, overall_score, distribution, rows = _compare_bgr_to_baseline(bgr)

    chart_url = None
    if save_chart:
        chart_name = f"user_donut_{uuid.uuid4().hex[:10]}.png"
        save_donut_chart(
            distribution,
            VIS_OUT_DIR / chart_name,
            title="User Eye Analysis",
            subtitle=f"State: {LEVEL_META[frontend_level]['label']} (Avg |Z| = {overall_score:.2f})",
        )
        chart_url = f"/api/v1/outputs/Member2_Visualizations/{chart_name}"

    return {
        "level": frontend_level,
        "backend_level": raw_level,
        "state_label": state_label,
        "deviation_score": round(overall_score, 4),
        "distribution": distribution,
        "chartImageUrl": chart_url,
        "details": rows,
    }


def get_reference_payload() -> dict:
    """Return Normal reference eye image and its generated Donut Chart PNG from Backend/Outputs."""
    preferred = NORMAL_REF_DIR / "171.jpg"
    if not preferred.exists():
        imgs = sorted(
            [p for p in NORMAL_REF_DIR.iterdir() if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png"}]
        )
        if not imgs:
            raise FileNotFoundError(f"No reference image found in {NORMAL_REF_DIR}")
        preferred = imgs[0]

    bgr = cv2.imread(str(preferred))
    frontend_level, _, _, overall_score, distribution, _ = _compare_bgr_to_baseline(bgr)

    ref_donut_path = VIS_OUT_DIR / "reference_donut.png"
    if not ref_donut_path.exists():
        save_donut_chart(
            distribution,
            ref_donut_path,
            title=f"Eye Distribution: {preferred.name}",
            subtitle=f"State: {LEVEL_META[frontend_level]['label']} (Avg |Z| = {overall_score:.2f})",
        )

    return {
        "referenceName": preferred.name,
        "eyeImageUrl": f"/api/v1/outputs/Normal_References/{preferred.name}",
        "chartImageUrl": "/api/v1/outputs/Member2_Visualizations/reference_donut.png",
        "distribution": distribution,
    }
