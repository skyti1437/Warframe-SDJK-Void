"""Export the shared renderer for this shell."""

import sys

if "." in __package__:
    from ..presentation import render
else:
    from presentation import render
sys.modules[__name__] = render
