class ResourceConflictError(ValueError):
    """Raised when a resource already exists."""


class ResourceNotFoundError(ValueError):
    """Raised when a resource is not found."""


class ConfigurationError(RuntimeError):
    """Raised when required runtime configuration is missing."""
