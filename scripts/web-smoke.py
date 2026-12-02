"""Boot an installed DSH profile, retrieve its Web boot graph and the plugin's browser bundle."""
import http.cookiejar
import json
import os
import re
import signal
import subprocess
import sys
import time
import urllib.request
from urllib.parse import urljoin, urlsplit
from pathlib import Path

binary, home, port = sys.argv[1:]
proc = subprocess.Popen(
    [binary, 'web', '--port', port, '--no-open'],
    env={**os.environ, 'DSH_HOME': str(Path(home).resolve())},
    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, start_new_session=True,
)
try:
    until = time.monotonic() + 35
    assert proc.stdout is not None
    os.set_blocking(proc.stdout.fileno(), False)
    output = b''
    while time.monotonic() < until and proc.poll() is None:
        output += proc.stdout.read() or b''
        found = re.search(rb'http://127\.0\.0\.1:\d+/\?token=[A-Za-z0-9_-]+', output)
        if not found:
            time.sleep(0.1)
            continue
        url = found.group().decode()
        http = urllib.request.build_opener(urllib.request.ProxyHandler({}),
                                          urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        with http.open(url, timeout=8) as res:
            page = res.read().decode()
        raw = re.search(r'(?:globalThis|window)\[["\']__DSH_BOOT__["\']\]\s*=\s*', page)
        assert raw, 'Web boot graph missing'
        graph, _ = json.JSONDecoder().raw_decode(page[raw.end():])
        expected = 'dsh-mobile-enhancements'
        def matching_entries(entry):
            if isinstance(entry, list):
                for item in entry: yield from matching_entries(item)
            if isinstance(entry, dict):
                if entry.get('id') == expected and isinstance(entry.get('url'), str):
                    yield entry
                for part in entry.values(): yield from matching_entries(part)
        entries = list(matching_entries(graph))
        assert entries, 'Plugin missing from Web boot graph'
        asset_url = urljoin(url, entries[0]['url'])
        assert urlsplit(asset_url).netloc == urlsplit(url).netloc, 'Plugin bundle is not same-origin'
        with http.open(asset_url, timeout=8) as res:
            client = res.read().decode()
        assert '__ModuleLoader__.load' in client and expected in client, 'Unexpected browser entry'
        print('Web boot graph and browser entry: PASS')
        break
    else:
        raise RuntimeError('Web startup did not return its listen address; exit=' + str(proc.poll()))
finally:
    if proc.poll() is None:
        try:
            os.killpg(proc.pid, signal.SIGTERM)
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGKILL)
