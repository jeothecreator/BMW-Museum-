"""Shared shorthand for vehicle specifications."""


def arch(x, z, r, rz=None, n=2.0, **k):
    return dict(x=x, z=z, rx=r, rz=rz or r, n=n, **k)


def flare(x, z, rx, rz=None, amp=0.03, soft=0.35, n=2.0, **k):
    return dict(x=x, z=z, rx=rx, rz=rz or rx, amp=amp, soft=soft, n=n, **k)


def rect(u0, u1, v0, v1, r=None):
    c = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    return [p + (r,) for p in c] if r is not None else c
