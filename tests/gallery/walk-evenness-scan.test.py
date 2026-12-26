"""Exercise the Most Holy Place picture gate on the real phone camera with an in-memory frame. Each case is a mutation the gate must refuse."""
import runpy
import unittest
from pathlib import Path

import numpy as np

reader = runpy.run_path(str(Path(__file__).resolve().parents[2] / 'scripts/measure-mhp-evenness.py'))
width, height = 375, 812


class PeakGate(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.labels = reader['figure_labels']('temple', width, height)

    def setUp(self):
        # beaten metal: broad tones from 90 to 140 down the wall, which the old gate refused and the ruling allows
        ramp = np.linspace(140, 90, height)[:, None, None]
        self.frame = np.broadcast_to(ramp, (height, width, 3)).astype(np.uint8).copy()

    def found(self):
        return '\n'.join(reader['measure']('frame', self.frame, self.labels))

    def test_metal_with_a_wide_range_of_tones_passes(self):
        self.assertEqual(self.found(), '')

    def test_one_blown_pixel(self):
        self.frame[0, 0] = 201
        self.assertIn('peak luma', self.found())

    def test_one_clipped_channel(self):
        self.frame[0, 0] = (252, 120, 20)
        self.assertIn('highest channel', self.found())

    def test_a_halo_round_the_ark(self):
        from scipy.ndimage import distance_transform_edt
        thing = np.isin(self.labels & 15, [1, 2]) | np.isin(self.labels, [5, 6])
        near = (distance_transform_edt(~thing) < 20) & (self.labels == 3)
        self.frame[near] = np.minimum(self.frame[near].astype(int) + 40, 199)
        self.assertIn('ring round the ark', self.found())

    def test_a_glowing_cover(self):
        self.frame[np.isin(self.labels & 15, [1, 2]) | np.isin(self.labels, [5, 6])] = 190
        self.assertIn('brightest object block', self.found())

    def test_a_missing_surface(self):
        thin = self.labels.copy(); thin[thin == 5] = 4
        self.assertIn('missing registered cover plate', '\n'.join(reader['measure']('frame', self.frame, thin)))

    def test_a_beam_above_the_ark(self):
        # drawn on a wide synthetic frame, where wall stands beside the ark as it does on a desk
        labels = np.full((300, 480), 3, np.uint8); labels[180:230, 200:280] = 6; labels[165:180, 200:280] = 5; labels[120:165, 200:225] = 1; labels[120:165, 255:280] = 2
        frame = np.full((300, 480, 3), 120, np.uint8)
        self.assertEqual(reader['measure']('frame', frame, labels), [])
        frame[0:110, 225:255] = 160
        self.assertIn('wall above the ark', '\n'.join(reader['measure']('frame', frame, labels)))

    def test_gold_registration_rejects_decorations_and_mixed_socket_pixels(self):
        scan = runpy.run_path(str(Path(__file__).resolve().parents[2]/'scripts/walk-gold-scan.py'))
        colors = np.array([[[34,50,85],[95,30,25],[62,62,62],[34,50,85]]],dtype=np.uint8)
        self.assertEqual(scan['navy_pixels'](colors,np.array([[15,15,15,0]])).tolist(),[[True,False,False,False]])
        codes = np.zeros((10,18),dtype=np.uint8)
        codes[3:8,4:10]=9
        x,y,r,t = scan['socket_box'](codes,9)
        self.assertTrue((codes[y:t,x:r]==9).all())
        self.assertIsNone(scan['socket_box'](codes,10))
        self.assertTrue(any(r[0]=='n/a' for r in scan['rows_for']('temple-07','cr-phone')))
        self.assertEqual(next(r[2] for r in scan['rows_for']('temple-07','cr-desk') if r[0]=='step'),(.04,.37,.08,.52))



if __name__ == '__main__':
    unittest.main()
