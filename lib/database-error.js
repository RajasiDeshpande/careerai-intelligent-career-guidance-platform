const unavailableCodes = new Set(["P1001", "P1002", "P1017", "P2024"]);

export function isDatabaseUnavailable(error) {
  if (unavailableCodes.has(error?.code ?? error?.errorCode)) return true;

  return (
    error?.name === "PrismaClientInitializationError" &&
    /can't reach database server|database server was reached but timed out|server has closed the connection/i.test(error.message)
  );
}
