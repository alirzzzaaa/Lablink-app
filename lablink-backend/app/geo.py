"""City coordinates and delivery fee helpers for Pakistan."""
import math
from typing import Optional, Tuple

CITY_COORDS = {
    "islamabad": (33.6844, 73.0479),
    "rawalpindi": (33.5651, 73.0169),
    "lahore": (31.5204, 74.3587),
    "karachi": (24.8607, 67.0011),
    "peshawar": (34.0151, 71.5249),
    "multan": (30.1575, 71.5249),
    "faisalabad": (31.4504, 73.1350),
    "quetta": (30.1798, 66.9750),
    "hyderabad": (25.3960, 68.3578),
    "sialkot": (32.4945, 74.5229),
    "gujranwala": (32.1877, 74.1945),
    "abbottabad": (34.1688, 73.2215),
}

# Friendly place names for common cities (shown in UI instead of degrees)
CITY_PLACE_NAMES = {
    "islamabad": "Blue Area, Islamabad",
    "rawalpindi": "Saddar, Rawalpindi",
    "lahore": "Jail Road, Lahore",
    "karachi": "Clifton, Karachi",
    "peshawar": "University Road, Peshawar",
    "multan": "Cantt, Multan",
    "faisalabad": "D Ground, Faisalabad",
    "quetta": "Jinnah Road, Quetta",
    "hyderabad": "Latifabad, Hyderabad",
    "sialkot": "Cantt, Sialkot",
    "gujranwala": "Satellite Town, Gujranwala",
    "abbottabad": "Main Bazaar, Abbottabad",
}


def city_coords(city: Optional[str]) -> Tuple[float, float]:
    if not city:
        return CITY_COORDS["islamabad"]
    key = city.strip().lower()
    for name, coords in CITY_COORDS.items():
        if name in key or key in name:
            return coords
    return CITY_COORDS["islamabad"]


def city_place_name(city: Optional[str]) -> str:
    """Return a readable area name for a city (never lat/lng)."""
    if not city:
        return "Islamabad"
    key = city.strip().lower()
    for name, label in CITY_PLACE_NAMES.items():
        if name in key or key in name:
            return label
    # If user already typed a full place name, keep it
    return city.strip()


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def estimate_delivery_fee(
    lab_city: Optional[str],
    delivery_city: Optional[str],
    lab_lat: Optional[float] = None,
    lab_lng: Optional[float] = None,
    dest_lat: Optional[float] = None,
    dest_lng: Optional[float] = None,
) -> float:
    """Variable delivery cost by distance / city (PKR)."""
    if lab_city and delivery_city and lab_city.strip().lower() == delivery_city.strip().lower():
        return 350.0

    if lab_lat is None or lab_lng is None:
        lab_lat, lab_lng = city_coords(lab_city)
    if dest_lat is None or dest_lng is None:
        dest_lat, dest_lng = city_coords(delivery_city)

    km = haversine_km(lab_lat, lab_lng, dest_lat, dest_lng)
    if km <= 15:
        return 350.0
    if km <= 50:
        return 550.0
    if km <= 150:
        return 900.0
    if km <= 400:
        return 1500.0
    return 2500.0
