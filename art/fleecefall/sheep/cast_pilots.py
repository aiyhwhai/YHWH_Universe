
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

# ==== ffh_cast_part20.py
# ---- part 20: BeetjiceeSheep, the clubhouse host. GodSheep's grin and pixel shades
# without the horns, a logo-free hoodie (hood down, mint drawstrings, kangaroo
# pocket, ribbed hem, neck and cuffs), black gloves, a gold chain with a coin
# pendant, and a gold coin held high. Coins carry a plain star: no third-party marks.

PED_COL['Beetjicee'] = '#D9B8FF'

CAST['Beetjicee'] = dict(
    seed=81, pos=(0, 0, 0), yaw=0.0, from_gs=True, skip=(' Horn',),
    wool=['#FFFFFF', '#FBF7F2', '#F5F0EA', '#FFFDF9', '#FFFFFF'],
    skin=dict(base='#F2DCC0', muzzle='#F2DCC0', nose='#4A2418', hoof='#1E1B22', limb='#E9CDB0', earin='#F4A3B5', rough=0.5, sheen=0.4),
    body=dict(torso_r=(0.50, 0.56, 0.50), torso_n=120, puff_r=(0.12, 0.18), curl_n=200, curl_r=(0.05, 0.08), chest_n=0,
              neck_c=(0.06, 0.0, 1.40), ruff_R=0.30, ruff_n=12, ruff_r=0.12, arm_mode='none',
              arm_r0=0.145, arm_r1=0.105, hand=(0.12, 0.105, 0.10), hoof=(0.14, 0.12), hoof_h=0.15, leg_r=0.08, leg_y=0.19,
              arm_r=[(0.02, -0.36, 1.30), (0.10, -0.84, 1.58), (0.16, -0.98, 2.00)],
              arm_l=[(0.02, 0.36, 1.26), (0.10, 0.74, 1.02), (0.22, 0.62, 0.82)],
              coat=dict(hem_z=0.50, top_z=1.42, open_bot=0.0, open_top=0.0, margin=0.0)),
    head=dict(pos=(0.10, 0.0, 1.86), rot=(0.04, -0.05, -0.05), k=1.04),
    acc=[('acc_backwool', dict()),
         ('acc_hoodie', dict()),
         ('acc_chain2', dict()),
         ('acc_coin', dict(hand='R'))],
)
if 'Beetjicee' not in dict(LINEUP):
    LINEUP.append(('Beetjicee', 5.74))


def c_build_from_gs(N, C):
    """c_build_god for any pilot: GodSheep's finished head (face, teeth, pixel shades),
    leaving out the parts named in C['skip']."""
    sc, coll = c_scene()
    win = bpy.context.window
    if win: win.scene = sc
    pfx = 'FFH C ' + N
    c_clear(pfx)
    seed = C.get('seed', 1)
    root = c_empty(pfx + ' root', coll, None, C.get('pos', (0, 0, 0)), (0, 0, C.get('yaw', 0.0)), C.get('scale', 1.0))
    M = c_char_mats(N, C)
    BP = dict(CAST_BODY, **C.get('body', {}))
    body = c_body(pfx, root, coll, BP, M, C['wool'], seed)
    HP = C['head']
    hpos = Vector(HP.get('pos', (0.10, 0.0, 1.70))) + Vector((0, 0, BP['lift']))
    H = c_empty(pfx + ' head', coll, root, hpos, HP.get('rot', (0, 0, 0)), HP.get('k', 1.0))
    skip = C.get('skip', ())
    src = bpy.data.objects['FFH GS head']
    for o in list(src.children):
        if o.type != 'MESH' or o.hide_render or any(s in o.name for s in skip):
            continue
        n = o.copy()
        n.name = pfx + ' ' + o.name.replace('FFH GS ', '')
        coll.objects.link(n)
        n.parent = H; n.matrix_parent_inverse = Matrix.Identity(4)
        n.matrix_basis = o.matrix_basis.copy()
    ctx = dict(N=N, pfx=pfx, root=root, H=H, coll=coll, M=M, info={}, bvh=None, body=body, C=C, BP=BP, sc=sc)
    for fn, kw in C.get('acc', []):
        globals()[fn](ctx, **kw)
    return ctx


def c_lineup_build(names=None):
    out = {}
    for N, y in LINEUP:
        if names and N not in names: continue
        pos, yaw = c_lineup_pos(N, y)
        C = CAST[N]; C['pos'] = pos; C['yaw'] = yaw
        if N == 'God':
            c_build_god(C)
        elif C.get('from_gs'):
            c_build_from_gs(N, C)
        else:
            c_build_char(N, C)
        out[N] = (pos, round(yaw, 3))
    return out


def acc_backwool(ctx, n=420, xmax=-0.02, zmin=-0.30, r=(0.075, 0.11), ear_y=0.80, ear_z=0.30, seed=91):
    """Wool over the back of a copied GodSheep head. GodSheep's horns frame that bare
    skin; a hornless pilot seen from the chase camera needs curls there instead."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    ho = bpy.data.objects[pfx + ' Head']
    mb = ho.matrix_basis
    me = ho.data
    bvh = BVHTree.FromPolygons([mb @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    rnd = random.Random(seed)
    specs = []
    for d in c_fib(n):
        if d.x > xmax or d.z < zmin: continue
        if abs(d.y) > ear_y and d.z < ear_z: continue
        loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
        if loc is None: continue
        rr = rnd.uniform(*r)
        specs.append((loc + nrm.normalized()*(rr*0.25), rr, 2))
    if specs:
        f2_obj(pfx + ' Back wool', c_wool_bm(specs, C['wool'], seed), [M['wool']], H, coll)
    ctx['info']['back_wool'] = len(specs)


def acc_hoodie(ctx, color='#2C2833', rib='#211E27', cord='#3DDC97', lining='#2FBF83', tip='#EEF3F0', pad=0.11, flare=0.05, se=2.4,
               shoulder=0.80, thick=0.03, sleeve_r=0.14, band_r=0.034, stripes=(0.40, 0.47), pocket=True, hood=True):
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    cv = dict(hem_z=0.50, top_z=1.42); cv.update(BP.get('coat', {}))
    hem_z, top_z = cv['hem_z'], cv['top_z']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, hem_z, top_z, pad, flare, se, shoulder)
    TAU = 2*math.pi
    mh = c_add_bump(f2_mat(pfx + ' Hoodie', color, rough=0.82, sheen=0.8), scale=170.0, strength=0.18, dist=0.0015)
    mr = f2_mat(pfx + ' Hoodie rib', rib, rough=0.9, sheen=0.6)

    def outward(bm):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.faces.ensure_lookup_table()
        f = bm.faces[len(bm.faces)//2]; cc = f.calc_center_median()
        if f.normal.dot(Vector((cc.x - C0.x, cc.y - C0.y, 0.0))) < 0:
            for f in bm.faces:
                f.normal_flip()

    # the body: one closed shell from the hem to the neckline
    rows, cols = 30, 96
    rings = [[spt(hem_z + (top_z - hem_z)*i/rows, TAU*j/cols, 0.0, lift) for j in range(cols)] for i in range(rows + 1)]
    bm = bmesh.new(); c_grid(bm, rings, closed=True); outward(bm)
    ctx['body']['hoodie_bvh'] = BVHTree.FromBMesh(bm)
    o = f2_obj(pfx + ' Hoodie', bm, [mh], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = thick; sm.offset = -1.0

    # ribbing: hem, neckline and cuffs
    rb = bmesh.new()
    hem = [spt(hem_z + 0.012, TAU*j/cols, 0.006, lift) for j in range(cols)]
    f2_sweep(rb, hem, [band_r]*cols, ring=12, closed=True, caps=False)
    neck = [spt(top_z - 0.004, TAU*j/cols, 0.004, lift) for j in range(cols)]
    f2_sweep(rb, neck, [band_r*0.85]*cols, ring=12, closed=True, caps=False)

    # sleeves over the arm paths, ending in a cuff above each glove
    sl = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body'].get('arm_paths', {}).get(side)
        if not path: continue
        p2 = path[:-1]
        f2_sweep(sl, p2, [sleeve_r*(1.0 - 0.12*k/max(1, len(p2) - 1)) for k in range(len(p2))], ring=24, closed=False, caps=True)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        rc = sleeve_r*0.86
        cuff = [end - dv*0.03 + (e1*math.cos(TAU*k/24) + e2*math.sin(TAU*k/24))*rc for k in range(24)]
        f2_sweep(rb, cuff, [band_r*0.95]*24, ring=10, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(sl, faces=sl.faces[:])
    f2_obj(pfx + ' Sleeves', sl, [mh], root, coll)
    mc = f2_mat(pfx + ' Cord', cord, rough=0.55, sheen=0.3)

    # two mint bands round each upper sleeve: colour that shows from the chase camera
    st = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body'].get('arm_paths', {}).get(side)
        if not path or not stripes: continue
        p2 = path[:-1]; m = len(p2) - 1
        for tt in stripes:
            x = tt*m; i0 = min(m - 1, int(x)); f = x - i0
            c = p2[i0].lerp(p2[i0 + 1], f)
            dv = (p2[i0 + 1] - p2[i0]).normalized()
            e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
            rr = sleeve_r*(1.0 - 0.12*tt) + 0.002
            ring_pts = [c + (e1*math.cos(TAU*k/32) + e2*math.sin(TAU*k/32))*rr for k in range(32)]
            f2_sweep(st, ring_pts, [0.012]*32, ring=8, closed=True, caps=False)
    if len(st.verts):
        bmesh.ops.recalc_face_normals(st, faces=st.faces[:])
        f2_obj(pfx + ' Stripes', st, [mc], root, coll)
    else:
        st.free()

    # the hood, down: a soft double roll behind the neck
    # (the upper roll is the hood's opening folded over, so it shows the mint lining)
    if hood:
        hb = bmesh.new(); lb = bmesh.new()
        n = 29
        for bmx, (dz, ex, r0, r1, span) in ((hb, (0.03, 0.07, 0.16, 0.06, 1.35)), (lb, (0.15, 0.16, 0.10, 0.045, 1.05))):
            pts, rr = [], []
            for k in range(n):
                t = k/(n - 1)
                w = math.sin(math.pi*t)
                ph = math.pi + (2*t - 1)*span
                pts.append(spt(top_z - 0.02 + dz*w, ph, ex*w + 0.02, lift))
                rr.append(r1 + (r0 - r1)*w**0.7)
            f2_sweep(bmx, pts, rr, ring=18, closed=False, caps=True)
        bmesh.ops.recalc_face_normals(hb, faces=hb.faces[:])
        bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
        f2_obj(pfx + ' Hood', hb, [mh], root, coll)
        f2_obj(pfx + ' Hood lining', lb, [f2_mat(pfx + ' Lining', lining, rough=0.7, sheen=0.6)], root, coll)

    # kangaroo pocket, with darker piping so it reads at game size
    if pocket:
        pb = bmesh.new()
        z0, z1 = hem_z + 0.08, hem_z + 0.36
        PR, PC = 8, 28
        grid = []
        for i in range(PR + 1):
            u = i/PR; z = z0 + (z1 - z0)*u
            half = 0.66 - 0.24*u
            grid.append([spt(z, -half + 2*half*j/PC, 0.012, lift) for j in range(PC + 1)])
        c_grid(pb, grid, closed=False); outward(pb)
        op = f2_obj(pfx + ' Pocket', pb, [mh], root, coll)
        sp = op.modifiers.new('solid', 'SOLIDIFY'); sp.thickness = 0.014; sp.offset = -1.0
        loop = [grid[0][j] for j in range(PC + 1)] + [grid[i][PC] for i in range(1, PR + 1)] \
            + [grid[PR][j] for j in range(PC - 1, -1, -1)] + [grid[i][0] for i in range(PR - 1, 0, -1)]
        loop = [p + Vector((p.x - C0.x, p.y - C0.y, 0.0)).normalized()*0.004 for p in loop]
        f2_sweep(rb, loop, [0.009]*len(loop), ring=8, closed=True, caps=False)

    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' Hoodie rib', rb, [mr], root, coll)

    # drawstrings with metal tips, through eyelets on the neckline
    cb = bmesh.new(); tb = bmesh.new()
    for s in (1, -1):
        pts = [spt(top_z - 0.05 - 0.30*k/9, s*(0.20 + 0.06*k/9), 0.020 + 0.008*k/9, lift) for k in range(10)]
        pts = globals()['catmull_open'](pts, 4)
        f2_sweep(cb, pts, [0.010]*len(pts), ring=10, closed=False, caps=True)
        d = (pts[-1] - pts[-2]).normalized()
        f2_sweep(tb, [pts[-1] - d*0.004, pts[-1] + d*0.05], [0.0145, 0.0135], ring=12, closed=False, caps=True)
        e = spt(top_z - 0.05, s*0.20, 0.004, lift)
        nrm = Vector((e.x - C0.x, e.y - C0.y, 0.0)).normalized()
        globals()['add_torus'](tb, c_frame_m4(e, nrm), 0.017, 0.0055, 18, 6)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' Cords', cb, [mc], root, coll)
    ob = f2_obj(pfx + ' Cord tips', tb, [c_glossy(pfx + ' Cord tip', tip, rough=0.25, metal=0.6, coat=0.3)], root, coll)
    c_sharp(ob)


def c_coin(bm, C, Nrm, Up, R, t, seg=48):
    """A coin centred on C, facing Nrm: a rounded rim and a recessed face on both sides."""
    M4 = c_frame_m4(C, Nrm, Up)
    h = t*0.5; rec = t*0.22
    prof = [(-h + rec, 0.0), (-h + rec, R*0.80), (-h, R*0.84), (-h, R*0.97), (-h*0.7, R), (h*0.7, R), (h, R*0.97),
            (h, R*0.84), (h - rec, R*0.80), (h - rec, 0.0)]
    c_lathe(bm, prof, seg, M4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


def c_coin_star(bm, C, Nrm, Up, R, t, both=False):
    """A raised five-point star on the coin's face (and back, with both)."""
    Z = Nrm.normalized(); X = (Up - Z*Up.dot(Z)).normalized(); Y = Z.cross(X)
    h = t*0.5; rec = t*0.22
    poly = [(u*R*0.60, v*R*0.60) for u, v in c_poly('star', n=5, r2=0.48)]
    for s in ((1, -1) if both else (1,)):
        Wn = Z*s
        c_prism(bm, poly, rec*1.1, C + Wn*(h - rec + rec*0.55), Y*s, X, Wn, bevel=rec*0.3)


def c_gold():
    return bpy.data.materials.get('FFH GS Gold') or c_glossy('FFH C Gold', '#F2B53C', rough=0.2, metal=1.0)


def acc_chain2(ctx, c=(0.12, 0.0, 1.36), rad=(0.46, 0.56), drop=0.26, n=48, R=0.040, r=0.012, sx=1.45, off=0.034,
               coin_R=0.095, coin_t=0.026):
    """acc_chain over the hoodie (or the wool), with a coin pendant on the front link."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bvh = ctx['body'].get('hoodie_bvh')
    if bvh is None:
        me = ctx['body']['wool'].data
        bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    cen = Vector(BP['torso_c']) + Vector((0, 0, lift))
    pts, nrms = [], []
    for k in range(n):
        ph = 2*math.pi*k/n
        p = Vector((c[0] + rad[0]*math.cos(ph), c[1] + rad[1]*math.sin(ph), c[2] + lift - drop*max(0.0, math.cos(ph))**2))
        d = p - cen; d.z *= 0.3; d.normalize()
        loc, nrm, idx, dist = bvh.ray_cast(p + d*1.0, -d, 2.0)
        if loc is not None:
            nn = nrm.normalized()
            if nn.dot(d) < 0: nn = -nn
            pts.append(loc + nn*off); nrms.append(nn)
        else:
            pts.append(p); nrms.append(d.copy())
    pts = f2_smooth_closed(pts, 2, 0.5)
    bm = bmesh.new()
    for k in range(n):
        p = pts[k]; T = (pts[(k + 1) % n] - pts[k - 1]).normalized()
        nn = (p - cen).normalized()
        Z = nn if k % 2 == 0 else T.cross(nn).normalized()
        X = T
        Y = Z.cross(X).normalized(); Z = X.cross(Y).normalized()
        M4 = Matrix((X, Y, Z)).transposed().to_4x4(); M4.translation = p
        globals()['add_torus'](bm, M4, R, r, 20, 8, sx)
    f2_obj(pfx + ' Chain', bm, [c_gold()], root, coll)
    # the pendant: a bail through the front link, then the coin lying on the chest
    nf = nrms[0]; p0 = pts[0]
    dn = Vector((0, 0, -1)); dn = (dn - nf*dn.dot(nf)).normalized()
    cb = bmesh.new()
    bail = p0 + dn*(R*0.9)
    globals()['add_torus'](cb, c_frame_m4(bail, nf.cross(dn), dn), 0.026, 0.008, 18, 6)
    ctr = bail + dn*(0.026 + coin_R*0.98) + nf*0.004
    c_coin(cb, ctr, nf, -dn, coin_R, coin_t)
    o1 = f2_obj(pfx + ' Pendant', cb, [c_gold()], root, coll); c_sharp(o1, 40)
    sb = bmesh.new(); c_coin_star(sb, ctr, nf, -dn, coin_R, coin_t)
    o2 = f2_obj(pfx + ' Pendant star', sb, [c_glossy(pfx + ' Coin star', '#FFE08A', rough=0.15, metal=1.0, coat=0.4)], root, coll)
    c_sharp(o2, 40)


def acc_coin(ctx, hand='R', R=0.19, t=0.04, grip=0.12, rise=0.72, fwd=0.03, face=(1.0, 0.0, 0.12), tilt=-0.12):
    """A big gold coin held up in one glove (its lower edge in the grip), a star on both faces."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ctx['body']['hands'][hand]
    Nrm = Vector(face).normalized()
    C = hc + hd*grip + Vector((fwd, 0.0, R*rise))
    upv = Vector((0.0, math.sin(tilt), math.cos(tilt)))
    cb = bmesh.new(); c_coin(cb, C, Nrm, upv, R, t)
    o1 = f2_obj(pfx + ' Coin', cb, [c_gold()], root, coll); c_sharp(o1, 40)
    sb = bmesh.new(); c_coin_star(sb, C, Nrm, upv, R, t, both=True)
    o2 = f2_obj(pfx + ' Coin star', sb, [c_glossy(pfx + ' Coin star', '#FFE08A', rough=0.15, metal=1.0, coat=0.4)], root, coll)
    c_sharp(o2, 40)


def c_stage_ped(N, pos, col='#FFFFFF'):
    """One lineup pedestal, as c_stage_lineup makes them, for a pilot added later."""
    sc, coll = c_scene()
    h = pos[2]; R = STAGE['ped_r']
    b = bmesh.new()
    c_lathe(b, [(0.0, 0.0), (0.0, R), (h - 0.035, R), (h - 0.01, R - 0.02), (h, R - 0.05), (h, 0.0)], 72, Matrix.Translation((pos[0], pos[1], 0.0)))
    c_stage_obj('FFH Stage Ped ' + N, b, [c_glossy('FFH Stage Ped ' + N, col, rough=0.28, metal=0.0, coat=0.6)], coll)
    rb = bmesh.new()
    globals()['add_torus'](rb, Matrix.Translation((pos[0], pos[1], h - 0.03)), R + 0.005, 0.022, 72, 10)
    c_stage_obj('FFH Stage Ped ring ' + N, rb, [c_glossy('FFH Stage Ring', '#FFFFFF', rough=0.15, coat=0.8)], coll)


def c_beet_build():
    """Build BeetjiceeSheep on its lineup slot, with its pedestal."""
    N = 'Beetjicee'
    y = dict(LINEUP)[N]
    pos, yaw = c_lineup_pos(N, y)
    C = CAST[N]; C['pos'] = pos; C['yaw'] = yaw
    ctx = c_build_from_gs(N, C)
    c_stage_ped(N, pos, PED_COL.get(N, '#FFFFFF'))
    return {'pos': [round(v, 3) for v in pos], 'yaw': round(yaw, 3),
            'objs': sorted(o.name[6:] for o in ctx['coll'].objects if o.name.startswith('FFH C ' + N + ' '))}


def c_solo_shot(N, fname, side=0.0, zc=1.75, dist=6.0, lens=72.0, fstop=2.0, pct=40, samples=24):
    """A quick solo render of one pilot on the stage, from the front (side=0) or any angle."""
    sc = bpy.data.scenes[CAST_SCN]
    try:
        c_portrait_solo(N)
        cam = c_portrait_cam(N, dist=dist, lens=lens, zc=zc, fstop=fstop, side=side)
        return c_render(sc, fname, pct=pct, samples=samples, cam=cam.name, res=(1080, 1350))
    finally:
        c_stage_show_all()
        sc.camera = bpy.data.objects['FFH Cam Lineup']
