#!/bin/bash
set -e

# Ensure media directories exist and are writable
MEDIA_DIR="${MEDIA_ROOT:-/media}"
mkdir -p "${MEDIA_DIR}/tmp" "${MEDIA_DIR}/generated_icons" "${MEDIA_DIR}/generated_thumbnails"

# Select the entrypoint given the APP_SERVICE
if [[ ${APP_SERVICE} == "wsgi" ]]; then
    # Run migrations and collect static files before starting the app
    ${APP_ENV}/bin/python manage.py migrate --no-input
    ${APP_ENV}/bin/python manage.py collectstatic --no-input

    # On a brand-new database (like a free demo host), load the Hotline's built-in
    # categories, species, counties and pages, once. The category icons are copied every start,
    # because free hosts empty the media folder on each restart.
    if [[ ${LOAD_INITIAL_DATA} == "true" ]]; then
      cp -rn /app/media.template/icons "${MEDIA_DIR}/"
      if ${APP_ENV}/bin/python manage.py shell -c "import sys; from oregoninvasiveshotline.species.models import Category; sys.exit(1 if Category.objects.exists() else 0)"; then
        echo "Loading the Hotline's starting data"
        ${APP_ENV}/bin/python manage.py loaddata severity category species counties pages
      fi
    fi

    if [[ ${ENABLE_DEBUGGER} == "true" ]]; then
      # Use Django dev server in debug mode (enables debugpy)
      echo "Starting in DEBUG mode with debugpy enabled"
      ${APP_ENV}/bin/python -Xfrozen_modules=off manage.py runserver 0.0.0.0:8000
    elif [[ ${DJANGO_ENV} == "docker" ]]; then
      ${APP_ENV}/bin/gunicorn -b 0.0.0.0:8000 --reload oregoninvasiveshotline.wsgi
    else
      # PORT and GUNICORN_WORKERS let small hosts (like Render's free plan) pick the port and use less memory.
      ${APP_ENV}/bin/gunicorn \
        --access-logfile '-' \
        --error-logfile '-' \
        --log-file '-' \
        --timeout 90 \
        --access-logformat '%({x-forwarded-for}i)s %(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s"' \
        --forwarded-allow-ips="${LOAD_BALANCER_IPS:-127.0.0.1}" \
        -w "${GUNICORN_WORKERS:-4}" \
        -b "0.0.0.0:${PORT:-8000}" \
        oregoninvasiveshotline.wsgi
    fi
elif [[ ${APP_SERVICE} == "celery" ]]; then
    exec ${APP_ENV}/bin/celery -A oregoninvasiveshotline worker -l INFO
elif [[ ${APP_SERVICE} == "scheduler" ]]; then
    exec ${APP_ENV}/bin/celery -A oregoninvasiveshotline beat --pidfile=`mktemp` -l INFO
elif [[ ${APP_SERVICE} == "test" ]]; then
    exec ${APP_ENV}/bin/python manage.py test
fi
