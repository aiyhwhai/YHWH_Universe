"""J5 / T34: the accessibility checklist at 200% text, on a laptop and on a
phone with touch. The checks live in tests/fleecefall-a11y.py; this file runs
its "large" part so CI can give it a runner of its own.
python tests/fleecefall-a11y-large.py http://localhost:8021/"""
import os
import runpy
import sys

sys.argv = [sys.argv[0], sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/', 'large']
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fleecefall-a11y.py'), run_name='__main__')
