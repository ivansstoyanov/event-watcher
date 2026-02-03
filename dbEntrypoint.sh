#!/bin/sh
set -e

# Wait for MongoDB (critical for startup)
if [ ! -z "$MONGODB_WAIT_HOST" ]; then
  echo "Waiting for MongoDB at $MONGODB_WAIT_HOST..."
  timeout=30
  while ! nc -z ${MONGODB_WAIT_HOST%:*} ${MONGODB_WAIT_HOST#*:} 2>/dev/null; do
    timeout=$((timeout - 1))
    if [ $timeout -le 0 ]; then
      echo "MongoDB timeout exceeded"
      exit 1
    fi
    sleep 1
  done
  echo "MongoDB is ready"
fi

exec "$@"