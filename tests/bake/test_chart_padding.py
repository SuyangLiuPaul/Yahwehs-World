"""Run the bake's numeric chart filter without importing Blender or writing an image."""
import ast
import math
from pathlib import Path
import unittest
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
module = ast.parse((ROOT / 'tools/bake/bake_walk.py').read_text())
functions = [n for n in module.body if isinstance(n, ast.FunctionDef) and n.name in ('gauss', 'finish')]


class ChartPaddingTest(unittest.TestCase):
    def test_islands_dilate_without_cross_chart_colour_or_visibility_bleed(self):
        size = 64
        ao = np.zeros((size, size, 4), dtype=np.float32)
        light = np.zeros_like(ao)
        direct = np.zeros_like(ao)
        normal = np.full_like(ao, .5)
        charts = []
        for x, colour, visibility in [(0, (1, 0, 0), 0), (32, (0, 0, 1), 1)]:
            charts.append(dict(x=x, y=0, w=32, h=32, cls=0))
            ao[10:22, x+10:x+22] = 1
            light[10:22, x+10:x+22, :3] = colour
            normal[10:22, x+10:x+22, 0] = 1
            direct[10:22, x+10:x+22, :3] = visibility / math.pi
        context = dict(np=np, math=math, AO={'int':ao}, SKY={'int':light/math.pi},
                       BOUNCE={'int':np.zeros_like(ao)}, LAMPS=None, NRM={'int':normal},
                       DIRECT={'int':direct}, toward=type('Direction', (), dict(x=1,y=0,z=0))(), SUN_E=1)
        exec(compile(ast.Module(body=functions, type_ignores=[]), 'bake-functions', 'exec'), context)
        rgb, ambient, visibility, mask, _ = context['finish']('int',size,charts,[],1.4)
        # At the original core and the dilated gutter the opposite island must
        # contribute precisely zero, including the sun-visibility channel.
        for y,x in [(12,12),(5,12),(26,12)]:
            self.assertTrue(mask[y,x])
            self.assertAlmostEqual(float(rgb[y,x,0]), 1, places=5)
            self.assertEqual(float(rgb[y,x,2]), 0)
            self.assertAlmostEqual(float(ambient[y,x]), 1, places=5)
            self.assertEqual(float(visibility[y,x]), 0)
            self.assertAlmostEqual(float(rgb[y,x+32,2]), 1, places=5)
            self.assertEqual(float(rgb[y,x+32,0]), 0)
            self.assertAlmostEqual(float(visibility[y,x+32]), 1, places=5)
        self.assertTrue(np.isfinite(rgb).all())


if __name__ == '__main__':
    unittest.main()
