from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from auth import get_current_owner
from database import get_collection
from models import StyleConfig

router = APIRouter(prefix="/products", tags=["Products & Trunks Configuration"])

DEFAULT_SIZES = [
    "75 cm (S)", "80 cm (M)", "85 cm (L)", "90 cm (XL)",
    "95 cm (2XL)", "100 cm (3XL)", "105 cm (4XL)", "110 cm (5XL)"
]

DEFAULT_COLORS = [
    "Navy Blue", "Charcoal Grey", "Pure White", "Jet Black",
    "Royal Blue", "Olive Green", "Printed Pattern"
]

DEFAULT_STYLES = [
    {
        "style_code": "TR-101",
        "style_name": "Classic Cotton Inner Elastic Trunk",
        "available_sizes": DEFAULT_SIZES[:6],
        "available_colors": DEFAULT_COLORS,
        "stitching_rate_per_piece": 18.50, # ₹18.50 / pc = ₹222 / dz
        "bom": [
            {"material_type": "Fabric (Cotton/Spandex)", "unit": "kg", "qty_per_piece": 0.08},
            {"material_type": "Waistband Elastic (35mm)", "unit": "m", "qty_per_piece": 0.65},
            {"material_type": "Care & Size Label", "unit": "pcs", "qty_per_piece": 2.0}
        ]
    },
    {
        "style_code": "TR-202",
        "style_name": "Ribbed Outer Woven Elastic Trunk",
        "available_sizes": DEFAULT_SIZES[:6],
        "available_colors": DEFAULT_COLORS,
        "stitching_rate_per_piece": 22.00, # ₹22.00 / pc = ₹264 / dz
        "bom": [
            {"material_type": "Fabric (Ribbed Cotton)", "unit": "kg", "qty_per_piece": 0.09},
            {"material_type": "Outer Jacquard Elastic (40mm)", "unit": "m", "qty_per_piece": 0.70},
            {"material_type": "Brand Tag & Care Label", "unit": "pcs", "qty_per_piece": 2.0}
        ]
    },
    {
        "style_code": "TR-303",
        "style_name": "Export Gym Athletic Trunk",
        "available_sizes": DEFAULT_SIZES,
        "available_colors": DEFAULT_COLORS,
        "stitching_rate_per_piece": 25.00,
        "bom": [
            {"material_type": "Fabric (Micro-Modal Stretch)", "unit": "kg", "qty_per_piece": 0.085},
            {"material_type": "Microfiber Elastic", "unit": "m", "qty_per_piece": 0.68},
            {"material_type": "Export Satin Label", "unit": "pcs", "qty_per_piece": 2.0}
        ]
    }
]

@router.get("")
def get_product_config():
    import copy
    styles_col = get_collection("styles")
    db_styles = list(styles_col.find({}, {"_id": 0}))

    if not db_styles:
        # Seed default styles
        styles_col.insert_many(copy.deepcopy(DEFAULT_STYLES))
        db_styles = list(styles_col.find({}, {"_id": 0}))

    return {
        "product_type": "TRUNKS (Men's Innerwear)",
        "tagline": "Manage Smarter. Grow Stronger.",
        "default_sizes": DEFAULT_SIZES,
        "default_colors": DEFAULT_COLORS,
        "packaging_conversions": {
            "pcs_per_dozen": 12,
            "dozens_per_box": 10,  # 120 pcs per box
            "pcs_per_box": 120
        },
        "styles": db_styles
    }

@router.post("/styles")
def create_or_update_style(style: StyleConfig, current_owner: dict = Depends(get_current_owner)):
    styles_col = get_collection("styles")
    styles_col.update_one(
        {"style_code": style.style_code},
        {"$set": style.model_dump()},
        upsert=True
    )
    return {"message": f"Style {style.style_code} saved successfully.", "style": style.model_dump()}
