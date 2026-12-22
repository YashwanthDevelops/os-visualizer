#!/bin/sh
set -eu
cd /var/cache/os-visualizer-l05
exec /usr/bin/setpriv --reuid=65534 --regid=65534 --groups="$(stat -c %g /dev/kvm)" --no-new-privs /usr/bin/python3 -IB session.py
