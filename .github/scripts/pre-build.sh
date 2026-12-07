#!/bin/bash

RANDOM_HASH=$(tr -dc "A-Z0-9" < /dev/urandom | head -c 8)

echo "{ "hash": "$RANDOM_HASH" }' > ./hash.json