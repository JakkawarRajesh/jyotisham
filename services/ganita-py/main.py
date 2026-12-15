"""
Tier 1 (Ganita) Astronomical Microservice — FastAPI + PySwissEph
Drop-in compatible with services/ganita-ts HTTP contracts for Docker/Linux or MSVC environments.
"""
from datetime import date, datetime, time, timedelta, timezone
from typing import Literal, Optional
from zoneinfo import ZoneInfo

import swisseph as swe
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Jyotisham Tier 1 Ganita Engine", version="1.0.0")


class NormalizedBirthInputModel(BaseModel):
    id: str
    fullName: str
    birthDate: str
    birthTime: str
    placeName: str
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    ianaTimezone: str
    utcIso: str
    localIso: str
    utcOffsetMinutes: float
    isDst: bool
    julianDayUt: float
    civilWeekdayIndex: int
    ageYearsAtReference: float
    isMinor: bool


class CalculationConfigModel(BaseModel):
    ayanamsa: Literal["LAHIRI", "RAMAN", "KP", "TRUE_CHITRA"] = "LAHIRI"
    nodeType: Literal["TRUE", "MEAN"] = "TRUE"
    houseSystem: Literal["WHOLE_SIGN", "SRIPATI", "EQUAL"] = "WHOLE_SIGN"
    dashaYearDays: float = 365.2425
    includeRahuKetuAspects: Optional[bool] = True


class PositionsRequest(BaseModel):
    input: NormalizedBirthInputModel
    config: CalculationConfigModel


class HousesRequest(BaseModel):
    julianDayUt: float
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    system: Literal["WHOLE_SIGN", "SRIPATI", "EQUAL"] = "WHOLE_SIGN"
    ayanamsa: Literal["LAHIRI", "RAMAN", "KP", "TRUE_CHITRA"] = "LAHIRI"


AYANAMSA_MAP = {
    "LAHIRI": swe.SIDM_LAHIRI,
    "RAMAN": swe.SIDM_RAMAN,
    "KP": swe.SIDM_KRISHNAMURTI,
    "TRUE_CHITRA": swe.SIDM_TRUE_CITRA,
}


def norm_deg(deg: float) -> float:
    return deg % 360.0


def jd_ut_to_iso(jd_ut: float, tz_name: str) -> str:
    y, m, d, hour_float = swe.revjul(jd_ut, swe.GREG_CAL)
    total_seconds = round(hour_float * 3600)
    base = datetime(y, m, d, tzinfo=timezone.utc) + timedelta(seconds=total_seconds)
    return base.astimezone(ZoneInfo(tz_name)).isoformat()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "tier": "Tier 1 Ganita Engine",
        "provider": "pyswisseph",
        "version": swe.version,
    }


class LuminaryRange(BaseModel):
    startDate: date
    endDate: date
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    ianaTimezone: str


@app.post("/v1/ganita/luminaries")
def calculate_luminaries(req: LuminaryRange):
    if not 0 <= (req.endDate - req.startDate).days <= 90:
        raise HTTPException(status_code=400, detail="Invalid date range")
    try:
        zone = ZoneInfo(req.ianaTimezone)
    except (ValueError, KeyError) as exc:
        raise HTTPException(status_code=400, detail="Unknown time zone") from exc
    utc = datetime.combine(req.startDate, time.min, zone).astimezone(timezone.utc)
    end = datetime.combine(req.endDate + timedelta(days=1), time.min, zone).astimezone(timezone.utc)
    swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)
    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
    samples = []
    previous_date = None
    while utc < end:
        _, jd = swe.utc_to_jd(utc.year, utc.month, utc.day, utc.hour, utc.minute, utc.second, swe.GREG_CAL)
        local_date = utc.astimezone(zone).date()
        if local_date != previous_date:
            previous_date = local_date
            try:
                status, rise = swe.rise_trans(
                    jd, swe.SUN, swe.CALC_RISE | swe.BIT_DISC_CENTER,
                    (req.longitude, req.latitude, 0.0), 1013.25, 15.0, swe.FLG_SWIEPH,
                )
                fallback = status != 0 or not jd <= rise[0] < jd + 1.5
                if not fallback:
                    sunrise = jd_ut_to_iso(rise[0], req.ianaTimezone)
            except swe.Error:
                fallback = True
            if fallback:
                sunrise = datetime.combine(local_date, time(6), zone).isoformat()
        samples.append({
            "utcIso": utc.isoformat(),
            "sunLon": norm_deg(swe.calc_ut(jd, swe.SUN, flags)[0][0]),
            "moonLon": norm_deg(swe.calc_ut(jd, swe.MOON, flags)[0][0]),
            "sunriseIso": sunrise,
            "fallback": fallback,
        })
        utc += timedelta(hours=1)
    return samples


@app.post("/v1/ganita/houses")
def get_houses(req: HousesRequest):
    swe.set_sid_mode(AYANAMSA_MAP[req.ayanamsa], 0, 0)
    code_map = {"WHOLE_SIGN": b"W", "SRIPATI": b"O", "EQUAL": b"E"}
    warning = None
    if abs(req.latitude) > 60:
        warning = f"High-latitude coordinate ({req.latitude:.2f}°): Equal/Whole Sign safeguards active."

    try:
        cusps, ascmc = swe.houses_ex(
            req.julianDayUt, req.latitude, req.longitude, code_map[req.system], swe.FLG_SIDEREAL
        )
    except Exception:
        warning = f"House system {req.system} hit a high-latitude singularity; reverted to Equal."
        cusps, ascmc = swe.houses_ex(
            req.julianDayUt, req.latitude, req.longitude, b"E", swe.FLG_SIDEREAL
        )

    asc = norm_deg(ascmc[0])
    mc = norm_deg(ascmc[1])
    if req.system == "WHOLE_SIGN":
        start = (int(asc // 30)) * 30.0
        cusp_list = [norm_deg(start + i * 30.0) for i in range(12)]
    else:
        cusp_list = [norm_deg(c) for c in cusps[:12]]

    return {
        "system": req.system,
        "ascendant": asc,
        "mc": mc,
        "cusps": cusp_list,
        "highLatitudeWarning": warning,
    }


@app.post("/v1/ganita/positions")
def calculate_positions(req: PositionsRequest):
    try:
        utc_dt = datetime.fromisoformat(req.input.utcIso.replace("Z", "+00:00")).astimezone(timezone.utc)
        sec_float = utc_dt.second + utc_dt.microsecond / 1_000_000.0
        _, jd_ut = swe.utc_to_jd(
            utc_dt.year, utc_dt.month, utc_dt.day, utc_dt.hour, utc_dt.minute, sec_float, swe.GREG_CAL
        )
        delta_t = swe.deltat(jd_ut)
        jd_et = jd_ut + delta_t

        swe.set_sid_mode(AYANAMSA_MAP[req.config.ayanamsa], 0, 0)
        ayanamsa_val = swe.get_ayanamsa_ut(jd_ut)
        flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED

        bodies = [
            ("Sun", swe.SUN),
            ("Moon", swe.MOON),
            ("Mars", swe.MARS),
            ("Mercury", swe.MERCURY),
            ("Jupiter", swe.JUPITER),
            ("Venus", swe.VENUS),
            ("Saturn", swe.SATURN),
            ("Rahu", swe.MEAN_NODE if req.config.nodeType == "MEAN" else swe.TRUE_NODE),
        ]

        planets = []
        rahu_entry = None
        for name, body_id in bodies:
            vals, _ = swe.calc_ut(jd_ut, body_id, flags)
            entry = {
                "planet": name,
                "longitude": norm_deg(vals[0]),
                "latitude": vals[1],
                "distanceAu": vals[2],
                "speedLongitude": vals[3],
                "speedLatitude": vals[4],
            }
            planets.append(entry)
            if name == "Rahu":
                rahu_entry = entry

        planets.append(
            {
                "planet": "Ketu",
                "longitude": norm_deg(rahu_entry["longitude"] + 180.0),
                "latitude": -rahu_entry["latitude"],
                "distanceAu": rahu_entry["distanceAu"],
                "speedLongitude": rahu_entry["speedLongitude"],
                "speedLatitude": -rahu_entry["speedLatitude"],
            }
        )

        houses = get_houses(
            HousesRequest(
                julianDayUt=jd_ut,
                latitude=req.input.latitude,
                longitude=req.input.longitude,
                system=req.config.houseSystem,
                ayanamsa=req.config.ayanamsa,
            )
        )

        tz = ZoneInfo(req.input.ianaTimezone)
        local_midnight = datetime.fromisoformat(f"{req.input.birthDate}T00:00:00").replace(tzinfo=tz).astimezone(timezone.utc)
        _, start_jd_ut = swe.utc_to_jd(
            local_midnight.year, local_midnight.month, local_midnight.day,
            local_midnight.hour, local_midnight.minute, float(local_midnight.second), swe.GREG_CAL
        )

        high_lat_fallback = bool(houses.get("highLatitudeWarning"))
        try:
            _, rise_res = swe.rise_trans(
                start_jd_ut, swe.SUN, swe.CALC_RISE | swe.BIT_DISC_CENTER,
                (req.input.longitude, req.input.latitude, 0.0), 1013.25, 15.0, swe.FLG_SWIEPH
            )
            sunrise_jd = rise_res[0]
            _, set_res = swe.rise_trans(
                sunrise_jd, swe.SUN, swe.CALC_SET | swe.BIT_DISC_CENTER,
                (req.input.longitude, req.input.latitude, 0.0), 1013.25, 15.0, swe.FLG_SWIEPH
            )
            sunset_jd = set_res[0]
            _, prev_res = swe.rise_trans(
                start_jd_ut - 1.25, swe.SUN, swe.CALC_RISE | swe.BIT_DISC_CENTER,
                (req.input.longitude, req.input.latitude, 0.0), 1013.25, 15.0, swe.FLG_SWIEPH
            )
            _, next_res = swe.rise_trans(
                sunrise_jd + 0.25, swe.SUN, swe.CALC_RISE | swe.BIT_DISC_CENTER,
                (req.input.longitude, req.input.latitude, 0.0), 1013.25, 15.0, swe.FLG_SWIEPH
            )
            sunrise_iso = jd_ut_to_iso(sunrise_jd, req.input.ianaTimezone)
            sunset_iso = jd_ut_to_iso(sunset_jd, req.input.ianaTimezone)
            prev_iso = jd_ut_to_iso(prev_res[0], req.input.ianaTimezone)
            next_iso = jd_ut_to_iso(next_res[0], req.input.ianaTimezone)
            is_before_sunrise = jd_ut < sunrise_jd
        except Exception:
            high_lat_fallback = True
            local_ref = datetime.fromisoformat(f"{req.input.birthDate}T06:00:00").replace(tzinfo=tz)
            sunrise_iso = local_ref.isoformat()
            sunset_iso = (local_ref + timedelta(hours=12)).isoformat()
            prev_iso = (local_ref - timedelta(days=1)).isoformat()
            next_iso = (local_ref + timedelta(days=1)).isoformat()
            is_before_sunrise = datetime.fromisoformat(req.input.localIso).hour < 6

        return {
            "julianDayUt": jd_ut,
            "julianDayEt": jd_et,
            "deltaTDays": delta_t,
            "ayanamsaValue": ayanamsa_val,
            "ascendantLongitude": houses["ascendant"],
            "mcLongitude": houses["mc"],
            "planets": planets,
            "sunriseIso": sunrise_iso,
            "sunsetIso": sunset_iso,
            "prevSunriseIso": prev_iso,
            "nextSunriseIso": next_iso,
            "isBeforeSunrise": is_before_sunrise,
            "highLatitudeFallbackUsed": high_lat_fallback,
            "providerName": "pyswisseph",
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
