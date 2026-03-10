import jwt from "jsonwebtoken";

export function signToken({ user, jwtSecret }) {
  return jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role ?? "patient" },
    jwtSecret,
    { expiresIn: "7d" }
  );
}

export function requireAuth(jwtSecret) {
  return (req, res, next) => {
    const header = req.header("authorization") ?? "";
    const [, token] = header.split(" ");
    if (!token) return res.status(401).json({ error: "missing_token" });
    try {
      const payload = jwt.verify(token, jwtSecret);
      req.user = { id: Number(payload.sub), email: payload.email, role: payload.role };
      return next();
    } catch {
      return res.status(401).json({ error: "invalid_token" });
    }
  };
}

