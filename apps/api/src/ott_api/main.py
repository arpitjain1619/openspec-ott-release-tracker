"""Application factory. Run with: uvicorn ott_api.main:create_app --factory"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ott_api.common.config import ApiSettings
from ott_api.common.constants import API_PREFIX, API_TITLE, API_VERSION, CORS_ALLOWED_METHODS
from ott_api.common.error_handlers import register_error_handlers
from ott_api.common.logging_config import configure_logging
from ott_api.common.request_context_middleware import REQUEST_ID_HEADER, RequestContextMiddleware
from ott_api.health.health_router import health_router
from ott_api.releases.releases_router import releases_router


def create_app(settings: ApiSettings | None = None) -> FastAPI:
    """Builds the app; settings are read from the environment when not given,
    so invalid configuration stops startup with a validation error."""
    resolved_settings = settings if settings is not None else ApiSettings()
    configure_logging(resolved_settings.log_level)

    app = FastAPI(title=API_TITLE, version=API_VERSION)
    app.state.settings = resolved_settings
    register_error_handlers(app)
    app.include_router(health_router, prefix=API_PREFIX)
    app.include_router(releases_router, prefix=API_PREFIX)

    # Middleware added last runs first: CORS wraps the request context so that
    # error responses produced by the context middleware still get CORS headers.
    app.add_middleware(RequestContextMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(resolved_settings.cors_origins),
        allow_methods=list(CORS_ALLOWED_METHODS),
        allow_headers=[REQUEST_ID_HEADER],
        expose_headers=[REQUEST_ID_HEADER],
    )
    return app
