import test from "node:test";
import assert from "node:assert/strict";
import { CompatibilityStatus } from "@wiremx/shared-types";
import { checkCompatibility, type CompatibilityInput, type CompatibilityRuleSource } from "./index.js";

type RuleCase = {
  id: string;
  condition: string;
  statusOnFail: CompatibilityStatus;
  input: Partial<CompatibilityInput>;
};

const BASE_INPUT: CompatibilityInput = {
  controllerVoltage: 3.3,
  partMinVoltage: 2.7,
  partMaxVoltage: 5.5,
  logicLevel: "3V3",
  interface: "I2C",
  requiredDriver: null,
  availableDrivers: [],
  controllerLogicLevel: "3.3V",
  partLogicLevel: "3.3V",
  partFamily: "sensor",
  partMpn: "GENERIC",
  partPackage: "TH module",
  supplyVoltage: 5,
  supplyInputVoltage: 12,
  busI2cDuplicateAddress: false,
  busI2cAddressNotDefined: false,
  busSpiDevices: 1,
  busSpiCsPins: 1,
  busOneWirePullupOhms: 4700,
  bomUsesBreadboard: false,
  assemblyBreadboardDirect: false,
  motorsTotalCurrentA: 0,
  driverMpn: null
};

const RULE_CASES: RuleCase[] = [
  {
    id: "rule_logic_5v_to_3v3_warning_01",
    condition: "controller.logic_level == '5V' && part.logic_level == '3.3V'",
    statusOnFail: CompatibilityStatus.Warning,
    input: { controllerLogicLevel: "5V", logicLevel: "5V", partLogicLevel: "3.3V" }
  },
  {
    id: "rule_voltage_out_of_range_conflict_01",
    condition: "controller.voltage < part.min_voltage || controller.voltage > part.max_voltage",
    statusOnFail: CompatibilityStatus.Conflict,
    input: { controllerVoltage: 6, partMinVoltage: 2.7, partMaxVoltage: 5.5 }
  },
  {
    id: "rule_logic_3v3_to_5v_only_conflict_01",
    condition: "controller.logic_level == '3.3V' && part.family == 'relay' && part.logic_level in ['5V-only','5V']",
    statusOnFail: CompatibilityStatus.Conflict,
    input: { controllerLogicLevel: "3.3V", partFamily: "relay", partLogicLevel: "5V-only" }
  },
  {
    id: "rule_l298n_logic_warning_01",
    condition: "part.mpn == 'L298N' && controller.logic_level == '3.3V'",
    statusOnFail: CompatibilityStatus.Warning,
    input: { partMpn: "L298N", controllerLogicLevel: "3.3V" }
  },
  {
    id: "rule_mq2_heater_5v_warning_01",
    condition: "part.mpn == 'MQ-2' && supply.voltage < 5",
    statusOnFail: CompatibilityStatus.Warning,
    input: { partMpn: "MQ-2", supplyVoltage: 3.3 }
  },
  {
    id: "rule_i2c_address_conflict_warning_01",
    condition: "bus.i2c.duplicate_address == true",
    statusOnFail: CompatibilityStatus.Warning,
    input: { busI2cDuplicateAddress: true }
  },
  {
    id: "rule_spi_cs_conflict_warning_01",
    condition: "bus.spi.devices > 1 && bus.spi.cs_pins < bus.spi.devices",
    statusOnFail: CompatibilityStatus.Warning,
    input: { busSpiDevices: 2, busSpiCsPins: 1 }
  },
  {
    id: "rule_lm7805_min_input_conflict_01",
    condition: "part.mpn == 'LM7805CT' && supply.input_voltage < 7",
    statusOnFail: CompatibilityStatus.Conflict,
    input: { partMpn: "LM7805CT", supplyInputVoltage: 6 }
  },
  {
    id: "rule_ams1117_min_input_conflict_01",
    condition: "part.mpn == 'AMS1117-3.3' && supply.input_voltage < 4.75",
    statusOnFail: CompatibilityStatus.Conflict,
    input: { partMpn: "AMS1117-3.3", supplyInputVoltage: 4.5 }
  },
  {
    id: "rule_smd_on_breadboard_warning_01",
    condition: "bom.uses_breadboard == true && part.package in ['SOT-223','SOIC','QFN','LGA']",
    statusOnFail: CompatibilityStatus.Warning,
    input: { bomUsesBreadboard: true, partPackage: "SOT-223" }
  },
  {
    id: "rule_ds18b20_pullup_warning_01",
    condition: "part.mpn == 'DS18B20' && bus.one_wire.pullup_ohms != 4700",
    statusOnFail: CompatibilityStatus.Warning,
    input: { partMpn: "DS18B20", busOneWirePullupOhms: 1000 }
  },
  {
    id: "rule_mpu6050_address_warning_01",
    condition: "part.mpn == 'MPU-6050' && bus.i2c.address_not_defined == true",
    statusOnFail: CompatibilityStatus.Warning,
    input: { partMpn: "MPU-6050", busI2cAddressNotDefined: true }
  },
  {
    id: "rule_hcsr04_echo_5v_warning_01",
    condition: "part.mpn == 'HC-SR04' && controller.logic_level == '3.3V'",
    statusOnFail: CompatibilityStatus.Warning,
    input: { partMpn: "HC-SR04", controllerLogicLevel: "3.3V" }
  },
  {
    id: "rule_l298n_current_budget_warning_01",
    condition: "driver.mpn == 'L298N' && motors.total_current_a > 2.0",
    statusOnFail: CompatibilityStatus.Warning,
    input: { driverMpn: "L298N", motorsTotalCurrentA: 2.5 }
  },
  {
    id: "rule_hlk_pm01_mains_conflict_01",
    condition: "part.mpn == 'HLK-PM01' && assembly.breadboard_direct == true",
    statusOnFail: CompatibilityStatus.Conflict,
    input: { partMpn: "HLK-PM01", assemblyBreadboardDirect: true }
  }
];

for (const ruleCase of RULE_CASES) {
  test(`seeded rule ${ruleCase.id} triggers expected status`, () => {
    const rule: CompatibilityRuleSource = {
      id: ruleCase.id,
      name: ruleCase.id,
      statusOnFail: ruleCase.statusOnFail,
      expression: {
        condition: ruleCase.condition,
        description_es: `descripcion ${ruleCase.id}`,
        severity: ruleCase.statusOnFail
      },
      active: true
    };

    const result = checkCompatibility({ ...BASE_INPUT, ...ruleCase.input }, { rules: [rule] });

    assert.equal(result.status, ruleCase.statusOnFail);
    assert.equal(result.checks.length, 1);
    assert.equal(result.checks[0]?.status, ruleCase.statusOnFail);
    assert.equal(result.checks[0]?.triggered, true);
    assert.equal(result.checks[0]?.message, `descripcion ${ruleCase.id}`);
  });
}
