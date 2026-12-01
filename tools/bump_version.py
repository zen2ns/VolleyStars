# Stamps ?v=<time> on every local script and stylesheet in index.html so browsers load the
# new files after an update instead of mixing old cached ones with new ones.
#   python3 tools/bump_version.py
import os, re, time
path = os.path.join(os.path.dirname(__file__), "..", "index.html")
html = open(path).read()
v = time.strftime("%Y%m%d%H%M")
html = re.sub(r'(src="js/[\w./-]+\.js)(\?v=\w+)?"', r'\1?v=%s"' % v, html)
html = re.sub(r'(href="(?:style|pixel)\.css)(\?v=\w+)?"', r'\1?v=%s"' % v, html)
open(path, "w").write(html)
print("version", v)
