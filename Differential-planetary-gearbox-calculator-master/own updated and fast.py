"""
Differential Planetary Gearbox Calculator
==========================================
Finds valid gear tooth combinations for a split-ring compound epicyclic
gearbox: sun1 = input, ring1 = fixed, ring2 = output.

Reference:
  https://juangg-projects.blogspot.ca/2018/02/split-ring-compound-epicyclicplanetary.html

Governing equations & constraints enforced:
  zr  = zs + 2*zp                        (gear geometry, both stages)
  (zr - zs) even                         (integer planet teeth)
  (zr + zs) % np == 0                    (equal planet spacing, both stages)
  (zs + zp)*sin(π/np) > zp               (planet-to-planet clearance, both stages)
  m1*(zp1+zs1) = m2*(zp2+zs2)           (equal center distance)
  zr2 = zr1*k + np
  zp2 = zp1*k
  gr = 1/((1-(zr1*zp2)/(zr2*zp1))/(1+(zr1/zs1)))
"""

import math

print("""
*************************************************
*   Differential Planetary Gearbox Calculator  *
*   (optimised + full constraint validation)   *
*************************************************
""")


def is_near_int(x, tol=0.01):
    """Return True if x is within tol of an integer."""
    return abs(round(x) - x) < tol


def compute_ratio(zr1, zp1, zs1, zr2, zp2):
    """
    Compute gear ratio. Returns None if the denominator is zero
    (degenerate / non-functional combination).
    """
    denom = (1 - (zr1 * zp2) / (zr2 * zp1)) / (1 + (zr1 / zs1))
    if denom == 0:
        return None
    return 1.0 / denom


def assembly_ok(zr, zs, np):
    """
    Planet spacing / assembly condition.
    (zr + zs) must be divisible by np  →  planets can be equally spaced.
    Equivalent: 2*(zs + zp) % np == 0.
    """
    return (zr + zs) % np == 0


def no_planet_clash(zs, zp, np):
    """
    Adjacent-planet clearance check (geometric interference).
    Distance between adjacent planet centres must exceed one planet pitch diameter:
      (zs + zp) * sin(π / np)  >  zp
    """
    return (zs + zp) * math.sin(math.pi / np) > zp


def run_calculation(od, mtr, Mtr, mt, mm, min_planets, max_planets):
    """
    Brute-force search over all valid gear combinations.

    Parameters
    ----------
    od          : float  – outside diameter (same units as module)
    mtr / Mtr   : float  – min / max target gear ratio
    mt          : int    – minimum number of teeth on any gear
    mm          : float  – minimum tooth module
    min_planets : int    – minimum number of planet gears
    max_planets : int    – maximum number of planet gears

    Returns
    -------
    Number of results found (int).
    """
    results = 0

    for np in range(min_planets, max_planets + 1):

        # k is a dimensionless scale factor between stage 1 and stage 2.
        # Using integer counter avoids floating-point accumulation errors.
        for k_int in range(1, 1001):          # k = 0 excluded (zp2 = 0 → div/0)
            k = k_int / 10.0                   # k ∈ {0.1, 0.2, …, 100.0}

            # Outer loop: multiples of np for zs1
            for zs1m in range(1, 200):         # start at 1; zs1=0 is degenerate
                zs1 = np * zs1m

                # Inner loop: multiples of np for zr1 (must be > zs1)
                for zr1m in range(zs1m + 1, 200):
                    zr1 = np * zr1m

                    # ── Stage-1 planet ────────────────────────────────────────
                    # zr - zs must be even (integer planet teeth)
                    if (zr1 - zs1) % 2 != 0:
                        continue
                    zp1 = (zr1 - zs1) // 2

                    # Assembly condition stage 1: (zr1 + zs1) % np == 0
                    # Note: because zr1 = np*zr1m and zs1 = np*zs1m, this is
                    # automatically satisfied here, but kept explicit for clarity.
                    if not assembly_ok(zr1, zs1, np):
                        continue

                    # Planet-clash check stage 1
                    if not no_planet_clash(zs1, zp1, np):
                        continue

                    # ── Stage-2 teeth ─────────────────────────────────────────
                    zp2_raw = zp1 * k
                    if not is_near_int(zp2_raw):
                        continue
                    zp2 = round(zp2_raw)

                    zr2_raw = zr1 * k + np
                    if not is_near_int(zr2_raw):
                        continue
                    zr2 = round(zr2_raw)

                    zs2_raw = zr2 - 2 * zp2
                    if not is_near_int(zs2_raw):
                        continue
                    zs2 = round(zs2_raw)

                    # zr2 - zs2 must be even (redundant given above, but explicit)
                    if (zr2 - zs2) % 2 != 0:
                        continue

                    # Assembly condition stage 2: (zr2 + zs2) % np == 0
                    if not assembly_ok(zr2, zs2, np):
                        continue

                    # Planet-clash check stage 2
                    if not no_planet_clash(zs2, zp2, np):
                        continue

                    # ── Minimum-teeth check ───────────────────────────────────
                    if min(zr1, zp1, zs1, zr2, zp2, zs2) < mt:
                        continue

                    # ── Module check ──────────────────────────────────────────
                    m1 = od / (zr1 + 2)
                    if m1 < mm:
                        continue

                    denom2 = zp2 + zs2
                    if denom2 == 0:
                        continue
                    m2 = (m1 * (zp1 + zs1)) / denom2
                    if m2 < mm:
                        continue

                    # ── Gear ratio ────────────────────────────────────────────
                    gr = compute_ratio(zr1, zp1, zs1, zr2, zp2)
                    if gr is None:
                        continue
                    gr = round(gr, 6)

                    if not (mtr <= gr <= Mtr):
                        continue

                    # ── Undercutting advisory (20° full-depth standard) ───────
                    undercut_warn = []
                    for label, z in [('zs1', zs1), ('zp1', zp1), ('zs2', zs2), ('zp2', zp2)]:
                        if z < 17:
                            undercut_warn.append(f'{label}={z}')

                    # ── Center distances (informational) ──────────────────────
                    a1 = m1 * (zs1 + zp1) / 2.0
                    a2 = m2 * (zs2 + zp2) / 2.0

                    # ── Valid result ──────────────────────────────────────────
                    results += 1
                    warn_str = (
                        f"\n   ⚠  Possible undercut: {', '.join(undercut_warn)}"
                        f" (< 17 teeth, consider profile shift)"
                        if undercut_warn else ""
                    )
                    print(f"""
 Result ─────────────────────── {results}

   GR  : {gr}
   np  : {np}   (number of planets)

   Stage 1
     zr1 : {zr1}   zp1 : {zp1}   zs1 : {zs1}
     m1  : {round(m1, 6)}   a1  : {round(a1, 4)}

   Stage 2
     zr2 : {zr2}   zp2 : {zp2}   zs2 : {zs2}
     m2  : {round(m2, 6)}   a2  : {round(a2, 4)}{warn_str}
""")

    return results


def get_float(prompt, positive=True):
    while True:
        try:
            val = float(input(prompt))
            if positive and val <= 0:
                print("  Value must be positive. Try again.")
                continue
            return val
        except ValueError:
            print("  Invalid input. Enter a number.")


def get_int(prompt, minimum=1):
    while True:
        try:
            val = int(input(prompt))
            if val < minimum:
                print(f"  Value must be at least {minimum}. Try again.")
                continue
            return val
        except ValueError:
            print("  Invalid input. Enter a whole number.")


def main():
    while True:
        print(" Enter parameters:")

        od  = get_float("   Outside diameter          : ")
        mtr = get_float("   Min target ratio           : ", positive=False)
        Mtr = get_float("   Max target ratio           : ", positive=False)
        if mtr > Mtr:
            print("  Min ratio must be ≤ max ratio. Try again.\n")
            continue

        mt  = get_int  ("   Min teeth per gear         : ", minimum=1)
        mm  = get_float("   Min tooth module            : ")
        mp  = get_int  ("   Min number of planets      : ", minimum=1)
        Mp  = get_int  ("   Max number of planets      : ", minimum=mp)
        if mp > Mp:
            print("  Min planets must be ≤ max planets. Try again.\n")
            continue

        confirm = input(" Proceed to calculation? (yes/no): ").strip().lower()
        if confirm != "yes":
            print(" Cancelled.\n")
            continue

        print("\n Please wait — this may take several minutes...\n")

        try:
            count = run_calculation(od, mtr, Mtr, mt, mm, mp, Mp)
        except KeyboardInterrupt:
            print("\n\n Calculation interrupted by user.")
            count = 0

        if count == 0:
            print(" No valid combinations found for the given parameters.")
        else:
            print(f"\n Calculation complete — {count} result(s) found.")

        again = input("\n Try again? (yes/no): ").strip().lower()
        if again != "yes":
            print(" Goodbye!")
            break
        print()


if __name__ == "__main__":
    main()