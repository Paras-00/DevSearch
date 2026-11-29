import os
from django.core.exceptions import ValidationError
from PIL import Image

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}
MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


def validate_image_file(file):
    """Validate uploaded image size, extension, and actual image integrity."""
    if not file:
        return

    if hasattr(file, 'size') and file.size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError('Image file size cannot exceed 5 MB.')

    ext = os.path.splitext(file.name)[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError(
            f'Unsupported file extension "{ext}". Allowed types: {", ".join(sorted(ALLOWED_IMAGE_EXTENSIONS))}.'
        )

    try:
        img = Image.open(file)
        img.verify()
        file.seek(0)
    except Exception:
        raise ValidationError('Uploaded file is not a valid or readable image.')
