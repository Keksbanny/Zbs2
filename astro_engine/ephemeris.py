"""
AstroCalc Ephemeris Initializer
Configures Swiss Ephemeris data path and ephemeris calculation flags.

The project-local ``ephe/`` directory (sepl_18.se1, semo_18.se1, seas_18.se1)
is always used. The path is resolved from this file's location so it works
regardless of the current working directory. If the Swiss Ephemeris files are
missing or damaged the engine fails loudly instead of silently falling back
to the lower-precision built-in Moshier ephemeris.
"""

import os
import swisseph as swe

_INITIALIZED = False
_VALIDATED = False

# Bodies whose files must be present for a usable Swiss Ephemeris installation.
# (Sun -> sepl_18.se1, Moon -> semo_18.se1)
_REQUIRED_PROBE_BODIES = (
    ("Sun", swe.SUN),
    ("Moon", swe.MOON),
)


def _project_ephe_path() -> str:
    """Absolute path to the project-local ``ephe`` directory (cwd-independent)."""
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base_dir, "ephe")


def init_ephemeris(custom_path: str = None) -> None:
    """
    Initialize Swiss Ephemeris.

    Uses the project-local ``ephe/`` directory by default. After setting the
    path, the installation is validated: if the required SE1 files are missing
    or damaged a clear ``RuntimeError`` is raised (no silent downgrade).
    """
    global _INITIALIZED, _VALIDATED

    target_dir: str
    if custom_path and os.path.isdir(custom_path):
        target_dir = os.path.abspath(custom_path)
    else:
        target_dir = _project_ephe_path()
        if not os.path.isdir(target_dir):
            raise RuntimeError(
                "Каталог эфемерид Swiss Ephemeris не найден: {0}. "
                "Поместите файлы sepl_18.se1, semo_18.se1 и seas_18.se1 "
                "в папку ephe/ проекта.".format(target_dir)
            )

    swe.set_ephe_path(target_dir)
    _INITIALIZED = True
    _VALIDATED = False
    _validate_ephe_files()


def _validate_ephe_files() -> None:
    """
    Probe Swiss Ephemeris with the high-precision (FLG_SWIEPH) flag only.

    A successful call returns the requested flag in ``rc``. Any exception or a
    differing return flag means the files are unusable (missing/damaged) or the
    engine silently switched to a less accurate mode.
    """
    global _VALIDATED
    if _VALIDATED:
        return

    flags = swe.FLG_SWIEPH
    jd = swe.julday(2000, 1, 1, 0.0)

    for body_name, body_id in _REQUIRED_PROBE_BODIES:
        try:
            _res, rc = swe.calc_ut(jd, body_id, flags)
        except Exception as exc:
            raise RuntimeError(
                "Swiss Ephemeris не может выполнить расчёт ({0}). Вероятно, файлы "
                "эфемерид sepl_18.se1 / semo_18.se1 / seas_18.se1 повреждены или "
                "отсутствуют. Восстановите корректные файлы в папке ephe/.".format(exc)
            ) from exc

        if rc != flags:
            raise RuntimeError(
                "Swiss Ephemeris не активен (iflag={0}, ожидался {1}). Возможно, файлы "
                "эфемерид повреждены либо pyswisseph использует резервный режим "
                "пониженной точности. Требуются валидные sepl_18.se1 / semo_18.se1 / "
                "seas_18.se1.".format(rc, flags)
            )

    _VALIDATED = True


def get_ephemeris_info() -> dict:
    """Return Swiss Ephemeris version and configuration status."""
    init_ephemeris()

    return {
        "version": swe.version,
        "engine": "Swiss Ephemeris (C-core via pyswisseph)",
        "ephe_path": (
            swe.ephe_path
            if hasattr(swe, "ephe_path")
            else _project_ephe_path()
        ),
        "precision": "High Precision (Swiss Ephemeris SE1)",
    }
