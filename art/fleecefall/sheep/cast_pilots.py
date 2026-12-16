
CAST = globals().get('CAST', {})
CAST['Party'] = dict(
    seed=3, pos=(0, 0, 0), yaw=0.0,
    wool=['#FFFFFF', '#FBF7F0', '#F7F2EA', '#FFFDF8'],
    skin=dict(base='#FBF2EA', muzzle='#F2CFC3', nose='#2A1A17', lip='#E39C9A', earin='#F6A2C0', hoof='#211A1A', blush='#F49AB0', blush_k=0.7),
    body=dict(torso_n=96, puff_r=(0.12, 0.17), arm_l=[(0.02, 0.40, 1.24), (0.06, 0.70, 1.45), (0.10, 0.74, 1.86)]),
    head=dict(pos=(0.12, 0.0, 1.72), rot=(0.0, -0.06, 0.0), k=1.0,
              head_r=(0.46, 0.43, 0.49), snout_dir=(1.0, 0.0, -0.28), snout_amt=0.34, snout_w=0.50, snout_p=2.2,
              face=dict(m_dir=(1.0, 0.0, -0.60), m_w=0.24, m_h=0.22, m_tc=0.08, m_dip=0.04, m_depth=0.22,
                        teeth_n=7, teeth_u=0.66, tooth_h=0.072, tongue='in', tongue_sz=(0.15, 0.11, 0.05),
                        nose_dir=(1.0, 0.0, -0.02), nose_h=(0.036, 0.074, 0.044), nose_taper=0.5, nostril_k=0.6),
              ear=dict(pos=(0.0, 0.44, 0.10), dir=(0.05, 1.0, -0.25), inner=(1.0, 0.0, 0.5), L=0.42, W=0.12, T=0.04, cup=0.5),
              crown_n=220, crown_zmin=0.18, crown_fx=0.22, crown_fz=0.62, crown_r=(0.08, 0.115),
              forelock=[((0.55, 0.0, 0.83), 0.12)]),
    acc=[('acc_shades', dict(shape='star', gx=0.165, gz=0.10, size=0.15, wrap=0.42, gap=0.06, frame='#FF3FA4', lens='#2BC8FF', lens_emit='#2BC8FF', lens_es=0.4)),
         ('acc_party_hat', dict(h=0.62, rb=0.19, pos_dir=(0.10, -0.32, 1.0), lean=0.3))],
)


CAST['Party']['body'].update(dict(curl_n=150, curl_r=(0.055, 0.085)))
CAST['Party']['acc'][0][1].update(dict(size=0.20, gz=0.07, gx=0.175, wrap=0.45))
CAST['Crazy'] = dict(
    seed=11, pos=(0, 0, 0), yaw=0.0,
    wool=['#FFFFFF', '#F8F4FF', '#F4EFFC', '#FFF9FD', '#FFFFFF'],
    skin=dict(base='#26262B', muzzle='#34343C', nose='#121214', lip='#2E2629', earin='#C2186B', hoof='#141416', limb='#24242A',
              blush='#5A2A3A', blush_k=0.25, rough=0.42, sheen=0.5, sss=0.05),
    body=dict(lift=0.62, torso_c=(0.0, 0.0, 1.02), torso_r=(0.62, 0.66, 0.60), torso_n=130, puff_r=(0.13, 0.18), curl_n=260, curl_r=(0.055, 0.085),
              neck_c=(0.30, 0.0, 1.38), ruff_R=0.26, ruff_n=0,
              arm_mode='skin', arm_skin_r=0.08,
              arm_l=[(0.25, 0.36, 0.95), (0.52, 0.50, 0.80), (0.66, 0.44, 0.66)],
              arm_r=[(0.25, -0.36, 0.95), (0.50, -0.52, 0.86), (0.70, -0.50, 0.80)],
              hand=(0.10, 0.10, 0.085), leg_y=0.24, hip_z=0.55, leg_r=0.085, hoof=(0.13, 0.12), hoof_h=0.14, foot_dx=-0.06,
              tail=(-0.62, 0.0, 1.05)),
    head=dict(pos=(0.50, 0.0, 1.58), rot=(0.22, -0.02, 0.10), k=1.0,
              head_r=(0.42, 0.40, 0.45), snout_dir=(1.0, 0.0, -0.36), snout_amt=0.36, snout_w=0.50, snout_p=2.2,
              face=dict(m_dir=(1.0, 0.0, -0.62), m_w=0.25, m_h=0.25, m_tc=0.08, m_dip=0.02, m_depth=0.22, cheek_amp=0.03,
                        lip_top=0.010, lip_bot=0.014, lip_corner=0.007,
                        teeth_n=9, teeth_u=0.62, tooth_h=0.055, tooth_t=0.028, fangs=True, fang_u=0.78, fang_len=0.11, fang_r=0.026,
                        tongue='out', tongue_side=-0.40, tongue_out_len=0.32, tongue_out_w=0.072, tongue_out_t=0.024,
                        nose_dir=(1.0, 0.0, -0.05), nose_h=(0.03, 0.06, 0.035), nose_taper=0.55, nostril_k=0.8, philtrum=False),
              ear=dict(pos=(-0.05, 0.40, 0.25), dir=(-0.05, 0.85, 0.65), inner=(1.0, 0.0, 0.15), L=0.40, W=0.13, T=0.04, cup=0.55),
              crown_n=200, crown_zmin=0.30, crown_fx=0.0, crown_fz=0.9, crown_r=(0.08, 0.12)),
    acc=[('acc_eyes', dict(gx=0.15, gz=0.20, R=0.125, out=0.62, irisL='#FF2E9E', irisR='#2BB8FF', lookL=(1.0, 0.40, 0.35), lookR=(1.0, -0.30, -0.10), iris_ang=0.60, pupil_ang=0.26)),
         ('acc_drool', dict(length=0.24)),
         ('acc_sprinkles', dict(n=80)),
         ('acc_trampoline', dict()) ],
)


CAST['Crazy']['body'].update(dict(lift=0.95))
CAST['Crazy']['head'].update(dict(rot=(0.18, 0.0, -0.12), snout_amt=0.30))
CAST['Crazy']['head']['face'].update(dict(tongue_out_w=0.085, tongue_out_t=0.02, tongue_out_len=0.30, tongue_side=-0.45))
CAST['Crazy']['acc'][0][1].update(dict(R=0.15, gz=0.22, gx=0.165, out=0.60))
CAST['Crazy']['acc'][2][1].update(dict(n=110, L=0.065, r=0.02))


CAST['Crazy']['skin'].update(dict(blush_k=0.0))
CAST['Crazy']['acc'][0][1].update(dict(pupil_ang=0.30, iris_ang=0.64))
CAST['Crazy']['acc'][2] = ('acc_sprinkles', dict(n=55, size=0.042))


CAST['Cool'] = dict(
    seed=21, pos=(0, 0, 0), yaw=0.0,
    wool=['#F3E6D2', '#EFE0C8', '#F7EBDA', '#EADBC2'],
    skin=dict(base='#7A4A2E', muzzle='#9A6446', nose='#2A160E', lip='#5E3423', earin='#C98A78', hoof='#3A2418', limb='#6E4229',
              blush='#C06A5A', blush_k=0.35, rough=0.48, sheen=0.45),
    body=dict(torso_n=90, puff_r=(0.12, 0.16), curl_n=120, curl_r=(0.05, 0.08), arm_mode='none',
              arm_l=[(0.02, 0.42, 1.22), (0.02, 0.62, 0.98), (0.12, 0.58, 0.76)],
              arm_r=[(0.02, -0.42, 1.22), (0.02, -0.62, 0.98), (0.12, -0.58, 0.76)], hoof=(0.12, 0.10)),
    head=dict(pos=(0.10, 0.0, 1.74), rot=(0.0, -0.04, 0.0), k=1.0,
              head_r=(0.46, 0.44, 0.48), snout_dir=(1.0, 0.0, -0.40), snout_amt=0.20, snout_w=0.60, snout_p=2.6,
              face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.17, m_h=0.035, m_tc=0.06, m_dip=0.05, m_depth=0.05, m_back=0.5, m_tilt=0.03,
                        lip_top=0.011, lip_bot=0.013, lip_corner=0.007, teeth_n=0, tongue=None, cheek_amp=0.025,
                        nose_dir=(1.0, 0.0, -0.22), nose_h=(0.04, 0.08, 0.05), nose_notch=0.12, nostril_k=0.6),
              ear=dict(pos=(0.0, 0.44, 0.12), dir=(0.0, 1.0, -0.15), inner=(1.0, 0.0, 0.4), L=0.36, W=0.12, T=0.04, cup=0.5),
              crown_n=260, crown_zmin=0.05, crown_fx=0.28, crown_fz=0.55, crown_r=(0.09, 0.13),
              forelock=[((0.5, 0.0, 0.86), 0.15), ((0.45, 0.25, 0.85), 0.12), ((0.45, -0.25, 0.85), 0.12)]),
    acc=[('acc_shades', dict(shape='round', gx=0.165, gz=0.11, size=0.115, wrap=0.40, gap=0.045, depth=0.03, frame='#1A1C22', lens='#1E88E5', lens_metal=0.6, inset=0.82)),
         ('acc_coat', dict())],
)


CAST['Cool']['body'].update(dict(arm_l=[(0.0, 0.44, 1.24), (0.0, 0.72, 1.00), (0.10, 0.70, 0.78)],
                                 arm_r=[(0.0, -0.44, 1.24), (0.0, -0.72, 1.00), (0.10, -0.70, 0.78)]))

# ==== ffh_chars_cool3.py


CAST['Cool']['body'].update(dict(
    arm_l=[(0.0, 0.44, 1.24), (-0.05, 0.74, 1.00), (0.24, 0.45, 0.78)],
    arm_r=[(0.0, -0.44, 1.24), (-0.05, -0.74, 1.00), (0.24, -0.45, 0.78)],
    coat=dict(hem_z=0.50, top_z=1.40, open_bot=0.55, open_top=0.30, margin=0.16)))
CAST['Cool']['acc'][1] = ('acc_coat', dict(color='#5C5A63'))

# ==== ffh_chars_cool4.py


CAST['Cool']['body'].update(dict(
    arm_l=[(0.0, 0.44, 1.24), (-0.03, 0.68, 1.00), (0.24, 0.45, 0.78)],
    arm_r=[(0.0, -0.44, 1.24), (-0.03, -0.68, 1.00), (0.24, -0.45, 0.78)]))
CAST['Cool']['acc'][1] = ('acc_coat', dict(color='#4F4D57'))

# ==== ffh_chars_astro.py


CAST['Astro'] = dict(
    seed=31, pos=(0, 0, 0), yaw=0.0,
    wool=['#FFFFFF', '#FBF6EE', '#F6EFE4', '#FFFDF8'],
    skin=dict(base='#E9B48E', muzzle='#F4CDAA', nose='#4A2418', lip='#C97A6A', earin='#F4A3A8', hoof='#6B3F22', limb='#D9A07A',
              blush='#F07F86', blush_k=0.85, rough=0.5, sheen=0.4),
    body=dict(torso_r=(0.50, 0.54, 0.50), torso_n=110, puff_r=(0.13, 0.19), curl_n=170, curl_r=(0.055, 0.085),
              hoof=(0.15, 0.13), hoof_h=0.16, leg_r=0.075,
              arm_l=[(0.02, 0.44, 1.22), (0.08, 0.70, 0.98), (0.16, 0.68, 0.74)],
              arm_r=[(0.02, -0.44, 1.22), (0.08, -0.70, 0.98), (0.16, -0.68, 0.74)]),
    head=dict(pos=(0.10, 0.0, 1.76), rot=(0.0, -0.04, 0.0), k=1.0,
              head_r=(0.46, 0.44, 0.47), snout_dir=(1.0, 0.0, -0.40), snout_amt=0.22, snout_w=0.58, snout_p=2.5,
              face=dict(m_dir=(1.0, 0.0, -0.70), m_w=0.15, m_h=0.04, m_tc=0.05, m_dip=0.06, m_depth=0.05, m_back=0.5,
                        lip_top=0.010, lip_bot=0.012, lip_corner=0.007, teeth_n=0, tongue=None, cheek_amp=0.035, blush_sig=0.10,
                        nose_dir=(1.0, 0.0, -0.30), nose_h=(0.046, 0.090, 0.056), nose_notch=0.22, nostril_k=0.55),
              ear=dict(pos=(-0.02, 0.44, -0.04), dir=(0.10, 1.0, -0.30), inner=(1.0, 0.0, 0.35), L=0.52, W=0.15, T=0.045, cup=0.55),
              crown=False),
    acc=[('acc_helmet', dict(RH=0.66, front=(1.0, 0.0, -0.10), cf=0.48, zb=-0.50, center=(0.03, 0.0, 0.02), shell='#C9CFD8', rim='#D9A441',
                             visor='#1A2238', visor_cut=-0.04, rivets=16, antenna=0.34,
                             wool=dict(n=190, band=0.22, r=(0.11, 0.17), emb=0.20, seed=33))),
         ('acc_cape', dict(color='#E3384A', top_z=1.40, bot_z=0.40)),
         ('acc_boots', dict(cuff='#F3EAD8', sole='#3A2A20'))],
)

# ==== ffh_chars_astro2.py


CAST['Astro']['skin'].update(dict(base='#DE9A6C', muzzle='#F0C39C', limb='#CF9068', blush='#EE6F7A', blush_k=0.9))
CAST['Astro']['head']['ear'] = dict(pos=(-0.02, 0.44, -0.10), dir=(0.0, 1.0, -0.22), inner=(1.0, 0.0, 0.30), L=0.74, W=0.19, T=0.05, cup=0.6)
CAST['Astro']['acc'][1] = ('acc_cape', dict(color='#E3384A', top_z=1.40, bot_z=0.40, amax1=1.62, flare=0.24))

# ==== ffh_chars_eng.py


CAST['Astro']['skin'].update(dict(base='#D48E60', muzzle='#E6A87E'))
CAST['Astro']['acc'][1][1].update(dict(color='#D62839'))
CAST['Engineer'] = dict(
    seed=41, pos=(0, 0, 0), yaw=0.0,
    wool=['#D9DADF', '#CDCFD5', '#E6E7EB', '#C3C5CC'],
    skin=dict(base='#F4F1EC', muzzle='#ECE4DE', nose='#1E1E22', lip='#B9A9A5', earin='#E9B7B9', hoof='#2B2B30', limb='#E6E2DD',
              blush='#F2A9AE', blush_k=0.35, rough=0.5, sheen=0.4),
    body=dict(torso_r=(0.48, 0.54, 0.48), torso_n=110, puff_r=(0.13, 0.19), curl_n=170, curl_r=(0.055, 0.085),
              arm_l=[(0.02, 0.44, 1.22), (0.10, 0.70, 0.98), (0.20, 0.66, 0.76)],
              arm_r=[(0.02, -0.44, 1.22), (0.10, -0.70, 0.98), (0.20, -0.66, 0.76)]),
    head=dict(pos=(0.10, 0.0, 1.74), rot=(0.0, -0.04, 0.0), k=1.0,
              head_r=(0.46, 0.44, 0.48), snout_dir=(1.0, 0.0, -0.35), snout_amt=0.28, snout_w=0.55, snout_p=2.4,
              face=dict(m_dir=(1.0, 0.0, -0.70), m_w=0.16, m_h=0.04, m_tc=0.05, m_dip=0.05, m_depth=0.05, m_back=0.5,
                        lip_top=0.010, lip_bot=0.012, lip_corner=0.007, teeth_n=0, tongue=None, cheek_amp=0.03,
                        nose_dir=(1.0, 0.0, -0.16), nose_h=(0.066, 0.135, 0.078), nose_notch=0.0, nose_taper=0.45, nostril_k=0.75),
              ear=dict(pos=(-0.02, 0.44, 0.02), dir=(0.0, 1.0, -0.45), inner=(1.0, 0.0, 0.4), L=0.44, W=0.15, T=0.045, cup=0.55),
              crown_n=240, crown_zmin=-0.12, crown_fx=0.22, crown_fz=0.62, crown_r=(0.09, 0.13),
              crown_excl=((-0.30, 0.0, 1.0), 0.42, 0.10)),
    acc=[('acc_goggles', dict(gx=0.17, gz=0.12, R=0.105, r=0.03, rim='#9AA2AC', lens='#16181C', strap='#5B3E2A')),
         ('acc_cap', dict(color='#3F9E4D', band='#E8913A', badge='#F4E9CF', tilt=(-0.30, 0.0, 1.0), c0=0.42, off=0.05)),
         ('acc_jetpack', dict(color='#E59A3A', x=-0.72, y=0.20, z=1.02)),
         ('acc_belt', dict(z=0.80))],
)

# ==== ffh_chars_eng2.py


CAST['Engineer']['head'].update(dict(crown_n=300, crown_zmin=-0.30, crown_fx=0.18, crown_fz=0.62, crown_r=(0.10, 0.15),
                                     crown_excl=((-0.30, 0.0, 1.0), 0.42, 0.03)))
CAST['Engineer']['acc'][2] = ('acc_jetpack', dict(color='#E59A3A', x=-0.70, y=0.27, z=1.20, h=0.66, r=0.13))
CAST['Engineer']['acc'][3] = ('acc_belt', dict(z=0.80, w=0.085, out=0.002))

# ==== ffh_chars_sc.py


CAST['Engineer']['head']['crown_excl'] = ((-0.30, 0.0, 1.0), 0.42, 0.06)
CAST['Sunny'] = dict(
    seed=51, pos=(0, 0, 0), yaw=0.0,
    wool=['#E4EBB8', '#D8E2A6', '#EEF2CB', '#CFDA98', '#E9EEC0'],
    skin=dict(base='#C9733D', muzzle='#F2B4A4', nose='#8E4450', lip='#C0707A', earin='#F09A6A', hoof='#4A3022', limb='#E8A48C',
              blush='#F08F8F', blush_k=0.45, rough=0.5, sheen=0.4, sd=(0.92, 0.0, -0.40)),
    body=dict(lift=0.14, torso_r=(0.46, 0.52, 0.47), torso_n=170, puff_r=(0.10, 0.14), curl_n=340, curl_r=(0.045, 0.07), lump=0.2, freq=2.4,
              leg_r=0.062,
              arm_l=[(0.02, 0.42, 1.22), (0.08, 0.68, 0.98), (0.16, 0.66, 0.76)],
              arm_r=[(0.02, -0.42, 1.22), (-0.06, -0.74, 1.02), (0.12, -0.54, 0.86)]),
    head=dict(pos=(0.12, 0.0, 1.74), rot=(0.0, -0.02, 0.08), k=1.0,
              head_r=(0.44, 0.41, 0.48), snout_dir=(1.0, 0.0, -0.45), snout_amt=0.42, snout_w=0.50, snout_p=2.2,
              face=dict(m_dir=(1.0, 0.0, -0.78), m_w=0.15, m_h=0.035, m_tc=0.05, m_dip=0.03, m_depth=0.05, m_back=0.5, m_tilt=0.045,
                        lip_top=0.011, lip_bot=0.013, lip_corner=0.007, teeth_n=0, tongue=None, cheek_amp=0.02,
                        nose_dir=(1.0, 0.0, -0.32), nose_h=(0.05, 0.10, 0.058), nose_notch=0.15, nostril_k=0.6),
              ear=dict(pos=(-0.04, 0.40, 0.20), dir=(-0.05, 0.85, 0.55), inner=(1.0, 0.0, 0.3), L=0.40, W=0.15, T=0.045, cup=0.6),
              crown_n=280, crown_zmin=0.12, crown_fx=0.24, crown_fz=0.60, crown_r=(0.07, 0.11),
              forelock=[((0.5, 0.0, 0.86), 0.12), ((0.42, 0.22, 0.88), 0.10), ((0.42, -0.22, 0.88), 0.10)]),
    acc=[('acc_shades', dict(shape='rrect', poly_kw=dict(w=1.0, h=0.66, r=0.24), gx=0.18, gz=0.11, size=0.155, wrap=0.42, gap=0.05, depth=0.036,
                             frame='#FFD21F', lens='#3A1612', lens_metal=0.35, inset=0.80)),
         ('acc_skateboard', dict(deck='#2F7A45', under='#F2C94C', wheel='#F4E6C6', L=0.56, Wd=0.17, z=0.10, kick=0.12))],
)
CAST['Candy'] = dict(
    seed=61, pos=(0, 0, 0), yaw=0.0,
    wool=['#FFFFFF', '#FDF1F8', '#EEF5FF', '#FFF5EA', '#F1FFF6', '#F8EEFF', '#FFFFFF'],
    skin=dict(base='#6B4430', muzzle='#8C5B41', nose='#2A1610', lip='#7A4636', earin='#E98AA8', hoof='#2E1E16', limb='#5E3A28',
              blush='#E06A80', blush_k=0.5, rough=0.45, sheen=0.45),
    body=dict(torso_n=120, puff_r=(0.12, 0.17), curl_n=200, curl_r=(0.05, 0.08),
              arm_l=[(0.02, 0.42, 1.24), (0.10, 0.68, 1.42), (0.16, 0.70, 1.72)],
              arm_r=[(0.02, -0.42, 1.24), (0.14, -0.70, 1.38), (0.22, -0.66, 1.66)]),
    head=dict(pos=(0.12, 0.0, 1.74), rot=(0.0, -0.06, -0.06), k=1.0,
              head_r=(0.45, 0.43, 0.47), snout_dir=(1.0, 0.0, -0.32), snout_amt=0.30, snout_w=0.52, snout_p=2.3,
              face=dict(m_dir=(1.0, 0.0, -0.62), m_w=0.23, m_h=0.20, m_tc=0.07, m_dip=0.04, m_depth=0.20,
                        teeth_n=6, teeth_u=0.62, tooth_h=0.06, tongue='out', tongue_side=0.12, tongue_out_len=0.24, tongue_out_w=0.08, tongue_out_t=0.022,
                        nose_dir=(1.0, 0.0, -0.06), nose_h=(0.036, 0.074, 0.044), nose_taper=0.5, nostril_k=0.6),
              ear=dict(pos=(0.0, 0.44, 0.10), dir=(0.05, 1.0, -0.20), inner=(1.0, 0.0, 0.5), L=0.40, W=0.13, T=0.04, cup=0.5),
              crown_n=230, crown_zmin=0.15, crown_fx=0.22, crown_fz=0.62, crown_r=(0.08, 0.12),
              forelock=[((0.55, 0.0, 0.83), 0.12)]),
    acc=[('acc_shades2', dict(shape='heart', gx=0.17, gz=0.09, size=0.15, wrap=0.42, gap=0.055, frame='#FF6A2B', lens='#FF6FB5', lens2='#36B5FF',
                              lens_emit=None, lens_es=0.0, inset=0.74)),
         ('acc_lollipop', dict(hand='L', stick=0.62, R=0.24, th=0.07))],
)

# ==== ffh_chars_sc2.py


CAST['Sunny']['skin'].update(dict(base='#C2672F', muzzle='#F0AE98', sd=(0.72, 0.0, -0.69)))
CAST['Sunny']['acc'][0][1].update(dict(gz=0.05, size=0.17, gx=0.185))
CAST['Candy']['acc'][0][1].update(dict(size=0.17, gz=0.07))
CAST['Candy']['body']['arm_r'] = [(0.02, -0.42, 1.24), (0.10, -0.72, 1.34), (0.18, -0.86, 1.58)]
CAST['Candy']['acc'][1] = ('acc_lollipop', dict(hand='L', stick=0.55, R=0.30, th=0.08,
                           colors=['#FF3B6B', '#FF9F1C', '#FFE14D', '#3DDC84', '#36B5FF', '#9B5DE5']))

# ==== ffh_chars_god.py


CAST['Sunny']['skin'].update(dict(base='#A8501E', muzzle='#F2A3A0', sd=(0.60, 0.0, -0.80), blush_k=0.3))
CAST['God'] = dict(
    seed=71, pos=(0, 0, 0), yaw=0.0,
    wool=['#FFF8EC', '#FBF0DC', '#F7EBD3', '#FFFDF6', '#FFF4E2'],
    skin=dict(base='#F2DCC0', muzzle='#F2DCC0', nose='#4A2418', hoof='#6B3F22', limb='#E9CDB0', earin='#F4A3B5', rough=0.5, sheen=0.4),
    body=dict(torso_r=(0.52, 0.58, 0.52), torso_n=130, puff_r=(0.13, 0.19), curl_n=210, curl_r=(0.055, 0.085),
              neck_c=(0.06, 0.0, 1.40), ruff_R=0.32, ruff_n=12, ruff_r=0.13,
              arm_r0=0.145, arm_r1=0.105, hand=(0.115, 0.10, 0.095), hoof=(0.14, 0.12), hoof_h=0.15, leg_r=0.08, leg_y=0.19,
              arm_r=[(0.02, -0.46, 1.28), (0.10, -0.76, 1.52), (0.12, -0.70, 1.90)],
              arm_l=[(0.02, 0.46, 1.26), (0.10, 0.74, 1.02), (0.22, 0.62, 0.82)]),
    head=dict(pos=(0.10, 0.0, 1.86), rot=(0.0, -0.04, 0.05), k=1.06),
    acc=[('acc_chain', dict(c=(0.14, 0.0, 1.34), rad=(0.44, 0.54), drop=0.32, n=48)),
         ('acc_bolt', dict(hand='R', scale=0.44, up=0.46, roll=-0.25))],
)

# ==== ffh_chars_god2.py


CAST['God']['body']['arm_r'] = [(0.02, -0.46, 1.30), (0.10, -0.88, 1.58), (0.18, -1.02, 2.06)]
CAST['God']['acc'][1] = ('acc_bolt', dict(hand='R', scale=0.46, up=0.40, roll=-0.30))

# ==== ffh_cast_part19.py
# ---- part 19: props cut from a pilot, for the game (the Engineer's twin-rocket pack that every pilot wears)
def g_export_prop(N, only, name, origin=(0.0, 0.0, 0.0), target_tris=2400, samples=16):
    """Export only the parts of pilot N whose names end with one of `only`, in the
    pilot's game frame (faces -Y in Blender, +Z in glTF), moved so `origin` (Blender
    game-frame coordinates) becomes the file's origin. Writes fleecefall-<name>-game.glb."""
    win = bpy.context.window
    src_scene = bpy.data.scenes[CAST_SCN]
    win.scene = src_scene
    dg = bpy.context.evaluated_depsgraph_get()
    tmp = bpy.data.scenes.get('FFH GLB Bake') or bpy.data.scenes.new('FFH GLB Bake')
    tmp.render.engine = 'CYCLES'; tmp.cycles.device = 'GPU'; tmp.cycles.samples = samples
    tc = bpy.data.collections.get('FFH GLB work') or bpy.data.collections.new('FFH GLB work')
    if tc.name not in tmp.collection.children:
        tmp.collection.children.link(tc)
    for o in list(tc.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh): bpy.data.meshes.remove(d)
    root = bpy.data.objects['FFH C ' + N + ' root']
    R = Matrix.Translation(Vector(origin) * -1) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ root.matrix_world.inverted()
    parts = []
    for o in bpy.data.collections[CAST_COLL].objects:
        if o.type != 'MESH' or not o.name.startswith('FFH C ' + N + ' '):
            continue
        if not any(o.name.endswith(' ' + k) for k in only):
            continue
        oe = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(oe, preserve_all_data_layers=True, depsgraph=dg)
        me.name = 'FFH GLB ' + o.name[6:]
        no = bpy.data.objects.new(me.name, me); tc.objects.link(no)
        no.matrix_world = R @ o.matrix_world
        parts.append(no)
    info = {'name': name, 'parts': [p.name for p in parts]}
    if not parts:
        win.scene = src_scene
        return info
    win.scene = tmp
    prefs = bpy.context.preferences.addons['cycles'].preferences
    old_dev = prefs.compute_device_type
    try:
        prefs.compute_device_type = 'OPTIX'
        saved = g_mat_override(parts)
        try:
            g_bake_colors(parts, samples)
        finally:
            g_mat_restore(saved)
        for o in parts:
            for i, m in enumerate(o.data.materials):
                o.data.materials[i] = g_class_mat(m)
            ca = o.data.color_attributes
            for a in [a.name for a in ca if a.name != 'Col']:
                ca.remove(ca[a])
            at = o.data.attributes
            for a in [a.name for a in at if a.name in ('wc', 'fx', 'sc')]:
                at.remove(at[a])
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts: o.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        if len(parts) > 1:
            bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        j.name = name.capitalize() + '_Body'; j.data.name = j.name
        info['tris_src'] = g_tris(j)
        ratio = min(1.0, float(target_tris) / max(1, info['tris_src']))
        if ratio < 0.999:
            md = j.modifiers.new('dec', 'DECIMATE'); md.ratio = ratio; md.use_collapse_triangulate = True
            bpy.ops.object.select_all(action='DESELECT'); j.select_set(True); bpy.context.view_layer.objects.active = j
            bpy.ops.object.modifier_apply(modifier='dec')
        for p in j.data.polygons: p.use_smooth = True
        info['tris'] = g_tris(j)
        lo = [min(v.co[i] for v in j.data.vertices) for i in range(3)]
        hi = [max(v.co[i] for v in j.data.vertices) for i in range(3)]
        info['min'] = [round(x, 3) for x in lo]; info['max'] = [round(x, 3) for x in hi]
        rootE = bpy.data.objects.new(name.capitalize(), None); tc.objects.link(rootE)
        j.parent = rootE
        os.makedirs(GLB_DIR, exist_ok=True)
        fp = os.path.join(GLB_DIR, 'fleecefall-%s-game.glb' % name)
        bpy.ops.object.select_all(action='DESELECT')
        rootE.select_set(True); j.select_set(True)
        bpy.context.view_layer.objects.active = rootE
        kw = dict(filepath=fp, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True, export_yup=True,
                  export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                  export_animations=False)
        try:
            bpy.ops.export_scene.gltf(export_vertex_color='MATERIAL', **kw)
        except TypeError:
            bpy.ops.export_scene.gltf(**kw)
        info['file'] = os.path.basename(fp); info['kb'] = round(os.path.getsize(fp) / 1024.0)
    finally:
        prefs.compute_device_type = old_dev
        win.scene = src_scene
    return info
