import { CompatibilityStatus } from "@wiremx/shared-types";

export interface CompatibilityInput {
  controllerVoltage: number;
  partMinVoltage: number;
  partMaxVoltage: number;
  logicLevel: "3V3" | "5V";
  interface: "I2C" | "SPI" | "UART" | "ADC" | "GPIO";
  requiredDriver?: string | null;
  availableDrivers: string[];
  controllerLogicLevel?: "3.3V" | "5V";
  partLogicLevel?: string | null;
  partFamily?: string | null;
  partMpn?: string | null;
  partPackage?: string | null;
  supplyVoltage?: number;
  supplyInputVoltage?: number;
  busI2cDuplicateAddress?: boolean;
  busI2cAddressNotDefined?: boolean;
  busSpiDevices?: number;
  busSpiCsPins?: number;
  busOneWirePullupOhms?: number;
  bomUsesBreadboard?: boolean;
  assemblyBreadboardDirect?: boolean;
  motorsTotalCurrentA?: number;
  driverMpn?: string | null;
}

export interface CompatibilityRuleSource {
  id: string;
  name: string;
  statusOnFail: CompatibilityStatus;
  expression: string | { condition: string; description_es?: string; severity?: string };
  active?: boolean;
}

type ParsedExpression = {
  condition: string;
  descriptionEs: string;
};

export interface CompatibilityResult {
  status: CompatibilityStatus;
  checks: Array<{
    ruleId: string;
    rule: string;
    status: CompatibilityStatus;
    message: string;
    triggered: boolean;
  }>;
}

function resolveStatus(checks: CompatibilityResult["checks"]): CompatibilityStatus {
  if (checks.some((c) => c.status === CompatibilityStatus.Conflict)) {
    return CompatibilityStatus.Conflict;
  }
  if (checks.some((c) => c.status === CompatibilityStatus.Warning)) {
    return CompatibilityStatus.Warning;
  }
  return CompatibilityStatus.Compatible;
}

function normalizeString(input: string | null | undefined): string {
  return String(input ?? "").trim().toUpperCase();
}

function isPackageInList(partPackage: string | null | undefined, expectedTokens: string[]): boolean {
  const value = normalizeString(partPackage);
  return expectedTokens.some((token) => value.includes(token));
}

function parseExpression(input: CompatibilityRuleSource["expression"]): ParsedExpression | null {
  if (typeof input === "string") {
    try {
      const parsed = JSON.parse(input) as { condition?: unknown; description_es?: unknown };
      const condition = typeof parsed.condition === "string" ? parsed.condition : "";
      const descriptionEs = typeof parsed.description_es === "string" ? parsed.description_es : "";
      return condition ? { condition, descriptionEs } : null;
    } catch {
      return null;
    }
  }

  const condition = typeof input.condition === "string" ? input.condition : "";
  const descriptionEs = typeof input.description_es === "string" ? input.description_es : "";
  return condition ? { condition, descriptionEs } : null;
}

const CONDITION_EVALUATORS: Record<string, (input: CompatibilityInput) => boolean> = {
  "controller.logic_level == '5V' && part.logic_level == '3.3V'": (input) =>
    normalizeString(input.controllerLogicLevel ?? (input.logicLevel === "5V" ? "5V" : "3.3V")) === "5V"
    && normalizeString(input.partLogicLevel) === "3.3V",
  "controller.voltage < part.min_voltage || controller.voltage > part.max_voltage": (input) =>
    input.controllerVoltage < input.partMinVoltage || input.controllerVoltage > input.partMaxVoltage,
  "controller.logic_level == '3.3V' && part.family == 'relay' && part.logic_level in ['5V-only','5V']": (input) => {
    const partLogic = normalizeString(input.partLogicLevel);
    return normalizeString(input.controllerLogicLevel ?? (input.logicLevel === "5V" ? "5V" : "3.3V")) === "3.3V"
      && normalizeString(input.partFamily) === "RELAY"
      && (partLogic === "5V-ONLY" || partLogic === "5V");
  },
  "part.mpn == 'L298N' && controller.logic_level == '3.3V'": (input) =>
    normalizeString(input.partMpn) === "L298N"
    && normalizeString(input.controllerLogicLevel ?? (input.logicLevel === "5V" ? "5V" : "3.3V")) === "3.3V",
  "part.mpn == 'MQ-2' && supply.voltage < 5": (input) =>
    normalizeString(input.partMpn) === "MQ-2" && (input.supplyVoltage ?? input.controllerVoltage) < 5,
  "bus.i2c.duplicate_address == true": (input) => Boolean(input.busI2cDuplicateAddress),
  "bus.spi.devices > 1 && bus.spi.cs_pins < bus.spi.devices": (input) => {
    const devices = input.busSpiDevices ?? 1;
    const csPins = input.busSpiCsPins ?? devices;
    return devices > 1 && csPins < devices;
  },
  "part.mpn == 'LM7805CT' && supply.input_voltage < 7": (input) =>
    normalizeString(input.partMpn) === "LM7805CT" && (input.supplyInputVoltage ?? input.controllerVoltage) < 7,
  "part.mpn == 'AMS1117-3.3' && supply.input_voltage < 4.75": (input) =>
    normalizeString(input.partMpn) === "AMS1117-3.3" && (input.supplyInputVoltage ?? input.controllerVoltage) < 4.75,
  "bom.uses_breadboard == true && part.package in ['SOT-223','SOIC','QFN','LGA']": (input) =>
    Boolean(input.bomUsesBreadboard)
    && isPackageInList(input.partPackage, ["SOT-223", "SOIC", "QFN", "LGA"]),
  "part.mpn == 'DS18B20' && bus.one_wire.pullup_ohms != 4700": (input) =>
    normalizeString(input.partMpn) === "DS18B20" && (input.busOneWirePullupOhms ?? 4700) !== 4700,
  "part.mpn == 'MPU-6050' && bus.i2c.address_not_defined == true": (input) =>
    normalizeString(input.partMpn) === "MPU-6050" && Boolean(input.busI2cAddressNotDefined),
  "part.mpn == 'HC-SR04' && controller.logic_level == '3.3V'": (input) =>
    normalizeString(input.partMpn) === "HC-SR04"
    && normalizeString(input.controllerLogicLevel ?? (input.logicLevel === "5V" ? "5V" : "3.3V")) === "3.3V",
  "driver.mpn == 'L298N' && motors.total_current_a > 2.0": (input) =>
    normalizeString(input.driverMpn) === "L298N" && (input.motorsTotalCurrentA ?? 0) > 2,
  "part.mpn == 'HLK-PM01' && assembly.breadboard_direct == true": (input) =>
    normalizeString(input.partMpn) === "HLK-PM01" && Boolean(input.assemblyBreadboardDirect)
};

export function checkCompatibility(
  input: CompatibilityInput,
  options: { rules?: CompatibilityRuleSource[] } = {}
): CompatibilityResult {
  const activeRules = (options.rules ?? []).filter((rule) => rule.active ?? true);
  const checks: CompatibilityResult["checks"] = [];

  for (const rule of activeRules) {
    const expression = parseExpression(rule.expression);
    if (!expression) {
      continue;
    }

    const evaluator = CONDITION_EVALUATORS[expression.condition];
    const triggered = evaluator ? evaluator(input) : false;

    checks.push({
      ruleId: rule.id,
      rule: rule.name,
      status: triggered ? rule.statusOnFail : CompatibilityStatus.Compatible,
      message: expression.descriptionEs || rule.name,
      triggered
    });
  }

  return {
    status: resolveStatus(checks),
    checks
  };
}
