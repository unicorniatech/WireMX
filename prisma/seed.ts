import { CompatibilityStatus, PrismaClient, VerificationState } from "@prisma/client";

const prisma = new PrismaClient();

type SeedComponent = {
  id: string;
  name: string;
  description: string;
  mpn: string;
  aliases: string[];
  family: string;
  confidenceScore: number;
  rawPayload: {
    logic_level: string;
    voltage: string;
    interface: string[];
    current_draw_ma: number;
    package: string;
  };
};

type SeedRule = {
  id: string;
  name: string;
  ruleType: "logic_level" | "voltage_range" | "power_budget" | "interface" | "package";
  statusOnFail: CompatibilityStatus;
  expression: {
    condition: string;
    description_es: string;
    severity: string;
  };
};

const components: SeedComponent[] = [
  {
    id: "cmp_esp32_wroom32_01",
    name: "ESP32-WROOM-32",
    description: "Módulo WiFi/Bluetooth para IoT con GPIO a 3.3V; ideal para control y telemetría en proyectos embebidos.",
    mpn: "ESP32-WROOM-32",
    aliases: ["ESP32", "ESP-WROOM-32", "ESP32 DEVKIT"],
    family: "microcontroller",
    confidenceScore: 90,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "3.0-3.6V",
      interface: ["I2C", "SPI", "UART", "ADC", "GPIO", "PWM"],
      current_draw_ma: 240,
      package: "SMD module"
    }
  },
  {
    id: "cmp_esp32_s3_wroom1_01",
    name: "ESP32-S3-WROOM-1",
    description: "Módulo ESP32-S3 con soporte de IA ligera y USB nativo; recomendado para visión y control inteligente.",
    mpn: "ESP32-S3-WROOM-1",
    aliases: ["ESP32-S3", "ESP32 S3", "ESP32S3"],
    family: "microcontroller",
    confidenceScore: 91,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "3.0-3.6V",
      interface: ["I2C", "SPI", "UART", "USB", "GPIO", "PWM"],
      current_draw_ma: 320,
      package: "SMD module"
    }
  },
  {
    id: "cmp_arduino_uno_r3_01",
    name: "Arduino Uno R3",
    description: "Placa basada en ATmega328P a 5V, común para prototipos de control, sensores y automatización educativa.",
    mpn: "A000066",
    aliases: ["Arduino UNO", "UNO R3", "ATmega328P board"],
    family: "microcontroller",
    confidenceScore: 88,
    rawPayload: {
      logic_level: "5V",
      voltage: "7-12V VIN / 5V logic",
      interface: ["I2C", "SPI", "UART", "ADC", "GPIO", "PWM"],
      current_draw_ma: 50,
      package: "DIP board"
    }
  },
  {
    id: "cmp_arduino_nano_01",
    name: "Arduino Nano",
    description: "Placa compacta con ATmega328P para proyectos en protoboard donde se necesita formato reducido.",
    mpn: "A000005",
    aliases: ["Nano", "Arduino Nano V3", "ATmega328P Nano"],
    family: "microcontroller",
    confidenceScore: 86,
    rawPayload: {
      logic_level: "5V",
      voltage: "7-12V VIN / 5V logic",
      interface: ["I2C", "SPI", "UART", "ADC", "GPIO", "PWM"],
      current_draw_ma: 45,
      package: "DIP board"
    }
  },
  {
    id: "cmp_rp2040_01",
    name: "Raspberry Pi Pico",
    description: "Tarjeta de desarrollo con RP2040 de doble núcleo, útil para control de periféricos y tareas en tiempo real.",
    mpn: "SC0915",
    aliases: ["RP2040", "Pico", "Raspberry Pico"],
    family: "microcontroller",
    confidenceScore: 87,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "1.8-5.5V",
      interface: ["I2C", "SPI", "UART", "PIO", "ADC", "GPIO", "PWM"],
      current_draw_ma: 100,
      package: "DIP board"
    }
  },
  {
    id: "cmp_stm32f103c8t6_01",
    name: "STM32 Blue Pill",
    description: "Placa de desarrollo STM32F103C8T6 para aplicaciones de control con mayor rendimiento que AVR clásico.",
    mpn: "STM32F103C8T6",
    aliases: ["Blue Pill", "STM32F103", "STM32"],
    family: "microcontroller",
    confidenceScore: 84,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "2.0-3.6V",
      interface: ["I2C", "SPI", "UART", "CAN", "USB", "GPIO", "PWM"],
      current_draw_ma: 80,
      package: "LQFP-48 board"
    }
  },
  {
    id: "cmp_dht22_01",
    name: "DHT22",
    description: "Sensor digital de temperatura y humedad con buena precisión para monitoreo ambiental doméstico.",
    mpn: "AM2302",
    aliases: ["DHT22", "AM2302", "sensor humedad"],
    family: "sensor",
    confidenceScore: 85,
    rawPayload: {
      logic_level: "3.3V/5V",
      voltage: "3.3-6V",
      interface: ["Single-wire"],
      current_draw_ma: 2,
      package: "TH module"
    }
  },
  {
    id: "cmp_ds18b20_01",
    name: "DS18B20",
    description: "Sensor de temperatura digital 1-Wire para medición precisa en líquidos, aire o superficies.",
    mpn: "DS18B20",
    aliases: ["DS18B20", "sensor temperatura one wire", "termómetro digital"],
    family: "sensor",
    confidenceScore: 88,
    rawPayload: {
      logic_level: "3.3V/5V",
      voltage: "3.0-5.5V",
      interface: ["1-Wire"],
      current_draw_ma: 1,
      package: "TO-92"
    }
  },
  {
    id: "cmp_hcsr04_01",
    name: "HC-SR04",
    description: "Sensor ultrasónico para medir distancia; el pin ECHO sale a 5V y requiere cuidado con ESP32.",
    mpn: "HC-SR04",
    aliases: ["HC-SR04", "ultrasonico", "sensor distancia"],
    family: "sensor",
    confidenceScore: 82,
    rawPayload: {
      logic_level: "5V",
      voltage: "5V",
      interface: ["GPIO trigger/echo"],
      current_draw_ma: 15,
      package: "TH module"
    }
  },
  {
    id: "cmp_am312_01",
    name: "AM312 PIR",
    description: "Sensor PIR miniatura para detección de movimiento en automatización y ahorro de energía.",
    mpn: "AM312",
    aliases: ["AM312", "PIR", "sensor movimiento"],
    family: "sensor",
    confidenceScore: 80,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "2.7-12V",
      interface: ["GPIO"],
      current_draw_ma: 0,
      package: "TH module"
    }
  },
  {
    id: "cmp_mq2_01",
    name: "MQ-2",
    description: "Sensor de gas y humo para detección básica; necesita calentador a 5V para operación estable.",
    mpn: "MQ-2",
    aliases: ["MQ2", "sensor gas", "sensor humo"],
    family: "sensor",
    confidenceScore: 81,
    rawPayload: {
      logic_level: "5V",
      voltage: "5V",
      interface: ["ADC", "GPIO"],
      current_draw_ma: 150,
      package: "TH module"
    }
  },
  {
    id: "cmp_bmp280_01",
    name: "BMP280",
    description: "Sensor barométrico con lectura de presión y temperatura para estaciones y altímetros IoT.",
    mpn: "BMP280",
    aliases: ["BMP280", "barometro", "sensor presion"],
    family: "sensor",
    confidenceScore: 86,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "1.71-3.6V",
      interface: ["I2C", "SPI"],
      current_draw_ma: 1,
      package: "LGA-8 module"
    }
  },
  {
    id: "cmp_mpu6050_01",
    name: "MPU-6050",
    description: "IMU de 6 ejes para inclinación y movimiento, útil en robots y estabilización.",
    mpn: "MPU-6050",
    aliases: ["MPU6050", "giroscopio", "acelerometro"],
    family: "sensor",
    confidenceScore: 86,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "2.3-3.4V",
      interface: ["I2C"],
      current_draw_ma: 4,
      package: "QFN-24 module"
    }
  },
  {
    id: "cmp_lm35dz_01",
    name: "LM35DZ",
    description: "Sensor analógico de temperatura lineal, fácil de integrar con ADC en controladores.",
    mpn: "LM35DZ",
    aliases: ["LM35", "sensor analogico temperatura", "temp analogica"],
    family: "sensor",
    confidenceScore: 83,
    rawPayload: {
      logic_level: "Analog",
      voltage: "4-30V",
      interface: ["ADC"],
      current_draw_ma: 0,
      package: "TO-92"
    }
  },
  {
    id: "cmp_bme280_01",
    name: "BME280",
    description: "Sensor ambiental de presión, humedad y temperatura para monitoreo integral en interiores.",
    mpn: "BME280",
    aliases: ["BME280", "sensor ambiental", "humedad presion"],
    family: "sensor",
    confidenceScore: 87,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "1.71-3.6V",
      interface: ["I2C", "SPI"],
      current_draw_ma: 1,
      package: "LGA module"
    }
  },
  {
    id: "cmp_bh1750_01",
    name: "BH1750",
    description: "Sensor digital de luz ambiental para automatizar iluminación y registrar lux.",
    mpn: "BH1750FVI",
    aliases: ["BH1750", "sensor luz", "luxometro"],
    family: "sensor",
    confidenceScore: 82,
    rawPayload: {
      logic_level: "3.3V/5V",
      voltage: "2.4-3.6V",
      interface: ["I2C"],
      current_draw_ma: 1,
      package: "SOP-8 module"
    }
  },
  {
    id: "cmp_aht20_01",
    name: "AHT20",
    description: "Sensor digital de humedad y temperatura con interfaz I2C para telemetría de ambiente.",
    mpn: "AHT20",
    aliases: ["AHT20", "sensor humedad digital", "sensor temperatura digital"],
    family: "sensor",
    confidenceScore: 81,
    rawPayload: {
      logic_level: "3.3V",
      voltage: "2.0-5.5V",
      interface: ["I2C"],
      current_draw_ma: 1,
      package: "DFN module"
    }
  },
  {
    id: "cmp_vl53l0x_01",
    name: "VL53L0X",
    description: "Sensor ToF para distancia por láser de corto alcance con buena repetibilidad en interiores.",
    mpn: "VL53L0CXV0DH/1",
    aliases: ["VL53L0X", "tof", "sensor distancia laser"],
    family: "sensor",
    confidenceScore: 83,
    rawPayload: {
      logic_level: "2.8V/3.3V",
      voltage: "2.6-3.5V",
      interface: ["I2C"],
      current_draw_ma: 20,
      package: "LGA-12 module"
    }
  },
  {
    id: "cmp_acs712_01",
    name: "ACS712 5A",
    description: "Sensor de corriente por efecto Hall para monitorear consumo en cargas DC/AC de baja potencia.",
    mpn: "ACS712ELCTR-05B-T",
    aliases: ["ACS712", "sensor corriente", "current sensor"],
    family: "sensor",
    confidenceScore: 80,
    rawPayload: {
      logic_level: "Analog",
      voltage: "5V",
      interface: ["ADC"],
      current_draw_ma: 10,
      package: "SOIC-8 module"
    }
  },
  {
    id: "cmp_relay_srd05_01",
    name: "Relay SRD-05VDC-SL-C",
    description: "Relevador electromecánico de 5V para conmutar cargas AC/DC mediante transistor de control.",
    mpn: "SRD-05VDC-SL-C",
    aliases: ["relay 5v", "relevador 5v", "srd 05vdc"],
    family: "relay",
    confidenceScore: 81,
    rawPayload: {
      logic_level: "5V-only",
      voltage: "5V coil",
      interface: ["GPIO"],
      current_draw_ma: 70,
      package: "TH relay"
    }
  },
  {
    id: "cmp_relay_hls8_01",
    name: "Relay HLS8-5VDC-S-C",
    description: "Relevador de 5V para maniobra de cargas discretas con aislamiento entre control y potencia.",
    mpn: "HLS8-5VDC-S-C",
    aliases: ["hls8 relay", "relevador hls8", "relay hls8"],
    family: "relay",
    confidenceScore: 78,
    rawPayload: {
      logic_level: "5V-only",
      voltage: "5V coil",
      interface: ["GPIO"],
      current_draw_ma: 75,
      package: "TH relay"
    }
  },
  {
    id: "cmp_irlz44n_01",
    name: "IRLZ44N",
    description: "MOSFET canal N de nivel lógico para conmutar cargas de potencia con control desde MCU.",
    mpn: "IRLZ44N",
    aliases: ["irlz44n", "mosfet logico", "transistor potencia"],
    family: "mosfet",
    confidenceScore: 84,
    rawPayload: {
      logic_level: "3.3V/5V gate",
      voltage: "55V max",
      interface: ["GPIO"],
      current_draw_ma: 0,
      package: "TO-220"
    }
  },
  {
    id: "cmp_irf520_01",
    name: "IRF520",
    description: "MOSFET canal N para manejo de cargas DC; requiere revisar Vgs para uso con 3.3V.",
    mpn: "IRF520",
    aliases: ["irf520", "modulo mosfet", "driver carga"],
    family: "mosfet",
    confidenceScore: 79,
    rawPayload: {
      logic_level: "5V gate recomendado",
      voltage: "100V max",
      interface: ["GPIO"],
      current_draw_ma: 0,
      package: "TO-220"
    }
  },
  {
    id: "cmp_l298n_01",
    name: "L298N",
    description: "Driver doble puente H para motores DC y paso a paso, común en robótica educativa.",
    mpn: "L298N",
    aliases: ["l298n", "driver motor", "puente h"],
    family: "motor_driver",
    confidenceScore: 83,
    rawPayload: {
      logic_level: "5V recomendado",
      voltage: "5-35V motor",
      interface: ["GPIO", "PWM"],
      current_draw_ma: 36,
      package: "Multiwatt-15 module"
    }
  },
  {
    id: "cmp_drv8833_01",
    name: "DRV8833",
    description: "Driver dual para motores DC de baja tensión, eficiente para robots compactos con batería.",
    mpn: "DRV8833",
    aliases: ["drv8833", "driver dual motor", "puente h bajo voltaje"],
    family: "motor_driver",
    confidenceScore: 85,
    rawPayload: {
      logic_level: "2-7V",
      voltage: "2.7-10.8V",
      interface: ["GPIO", "PWM"],
      current_draw_ma: 10,
      package: "HTSSOP-16 module"
    }
  },
  {
    id: "cmp_buzzer_active_5v_01",
    name: "Buzzer activo 5V",
    description: "Zumbador activo para alarmas simples; genera tono fijo al energizarse.",
    mpn: "CEM-1203(42)",
    aliases: ["buzzer activo", "zumbador 5v", "alarma buzzer"],
    family: "buzzer",
    confidenceScore: 76,
    rawPayload: {
      logic_level: "5V",
      voltage: "3-5V",
      interface: ["GPIO"],
      current_draw_ma: 30,
      package: "TH"
    }
  },
  {
    id: "cmp_buzzer_passive_5v_01",
    name: "Buzzer pasivo 5V",
    description: "Zumbador pasivo controlable por PWM para melodías y alertas con diferentes tonos.",
    mpn: "PKM13EPYH4000-A0",
    aliases: ["buzzer pasivo", "zumbador pasivo", "buzzer pwm"],
    family: "buzzer",
    confidenceScore: 77,
    rawPayload: {
      logic_level: "5V",
      voltage: "3-5V",
      interface: ["PWM", "GPIO"],
      current_draw_ma: 25,
      package: "TH"
    }
  },
  {
    id: "cmp_ssd1306_oled_01",
    name: "OLED 128x64 SSD1306",
    description: "Pantalla OLED compacta para telemetría y menús en proyectos embebidos por I2C.",
    mpn: "SSD1306",
    aliases: ["oled 128x64", "ssd1306", "pantalla oled"],
    family: "display",
    confidenceScore: 88,
    rawPayload: {
      logic_level: "3.3V/5V",
      voltage: "3.3-5V",
      interface: ["I2C", "SPI"],
      current_draw_ma: 25,
      package: "TH module"
    }
  },
  {
    id: "cmp_lcd1602_i2c_01",
    name: "LCD 16x2 con backpack I2C",
    description: "Pantalla LCD alfanumérica con adaptador I2C para reducir pines en el microcontrolador.",
    mpn: "PCF8574",
    aliases: ["lcd 16x2", "1602 i2c", "pantalla lcd"],
    family: "display",
    confidenceScore: 82,
    rawPayload: {
      logic_level: "5V",
      voltage: "5V",
      interface: ["I2C"],
      current_draw_ma: 30,
      package: "TH module"
    }
  },
  {
    id: "cmp_max7219_matrix_01",
    name: "Módulo matriz LED MAX7219",
    description: "Matriz LED controlada por SPI para texto y patrones en paneles de bajo costo.",
    mpn: "MAX7219CNG",
    aliases: ["max7219", "matriz led", "display dot matrix"],
    family: "display",
    confidenceScore: 80,
    rawPayload: {
      logic_level: "5V",
      voltage: "4-5.5V",
      interface: ["SPI"],
      current_draw_ma: 330,
      package: "DIP-24 module"
    }
  },
  {
    id: "cmp_tm1637_01",
    name: "Display 4 dígitos TM1637",
    description: "Display de 7 segmentos con protocolo de 2 hilos para indicadores numéricos simples.",
    mpn: "TM1637",
    aliases: ["tm1637", "display 4 digitos", "7 segmentos"],
    family: "display",
    confidenceScore: 78,
    rawPayload: {
      logic_level: "3.3V/5V",
      voltage: "3.3-5V",
      interface: ["2-wire proprietary"],
      current_draw_ma: 80,
      package: "TH module"
    }
  },
  {
    id: "cmp_lm7805_01",
    name: "Regulador LM7805",
    description: "Regulador lineal de 5V para convertir entradas mayores con simplicidad en prototipos.",
    mpn: "LM7805CT",
    aliases: ["7805", "lm7805", "regulador 5v"],
    family: "power",
    confidenceScore: 84,
    rawPayload: {
      logic_level: "N/A",
      voltage: "7-25V input / 5V output",
      interface: ["Power"],
      current_draw_ma: 1000,
      package: "TO-220"
    }
  },
  {
    id: "cmp_ams1117_33_01",
    name: "Regulador AMS1117-3.3",
    description: "LDO de 3.3V para alimentar lógica moderna desde rieles de 5V.",
    mpn: "AMS1117-3.3",
    aliases: ["ams1117", "regulador 3.3v", "ldo 3.3"],
    family: "power",
    confidenceScore: 82,
    rawPayload: {
      logic_level: "N/A",
      voltage: "4.75-12V input / 3.3V output",
      interface: ["Power"],
      current_draw_ma: 800,
      package: "SOT-223"
    }
  },
  {
    id: "cmp_mt3608_01",
    name: "Convertidor elevador MT3608",
    description: "Módulo boost DC-DC para elevar voltaje en sistemas con baterías de una celda.",
    mpn: "MT3608",
    aliases: ["mt3608", "boost converter", "elevador dc dc"],
    family: "power",
    confidenceScore: 80,
    rawPayload: {
      logic_level: "N/A",
      voltage: "2-24V input / up to 28V output",
      interface: ["Power"],
      current_draw_ma: 2000,
      package: "SOT-23-6 module"
    }
  },
  {
    id: "cmp_hlk_pm01_01",
    name: "Módulo AC-DC HLK-PM01",
    description: "Fuente encapsulada de 5V desde red AC; requiere medidas de aislamiento y seguridad.",
    mpn: "HLK-PM01",
    aliases: ["hlk-pm01", "ac dc 5v", "fuente encapsulada"],
    family: "power",
    confidenceScore: 79,
    rawPayload: {
      logic_level: "N/A",
      voltage: "100-240VAC input / 5V output",
      interface: ["Power"],
      current_draw_ma: 600,
      package: "Encapsulated module"
    }
  },
  {
    id: "cmp_mb102_01",
    name: "Protoboard MB-102 830 puntos",
    description: "Protoboard de 830 puntos para pruebas rápidas sin soldadura en desarrollo electrónico.",
    mpn: "BB-830",
    aliases: ["mb-102", "protoboard 830", "breadboard"],
    family: "prototyping",
    confidenceScore: 75,
    rawPayload: {
      logic_level: "N/A",
      voltage: "N/A",
      interface: ["Mechanical"],
      current_draw_ma: 0,
      package: "Breadboard"
    }
  },
  {
    id: "cmp_jumper_mm_40_01",
    name: "Kit jumper M-M 40 piezas",
    description: "Juego de cables macho-macho para protoboard y conexión rápida de señales.",
    mpn: "ELEGOO-JW-MM40",
    aliases: ["jumper macho macho", "cables dupont mm", "jumpers mm"],
    family: "prototyping",
    confidenceScore: 76,
    rawPayload: {
      logic_level: "N/A",
      voltage: "N/A",
      interface: ["Mechanical"],
      current_draw_ma: 0,
      package: "Cable kit"
    }
  },
  {
    id: "cmp_jumper_mf_40_01",
    name: "Kit jumper M-F 40 piezas",
    description: "Juego de cables macho-hembra para conectar módulos y headers con facilidad.",
    mpn: "ELEGOO-JW-MF40",
    aliases: ["jumper macho hembra", "cables dupont mf", "jumpers mf"],
    family: "prototyping",
    confidenceScore: 76,
    rawPayload: {
      logic_level: "N/A",
      voltage: "N/A",
      interface: ["Mechanical"],
      current_draw_ma: 0,
      package: "Cable kit"
    }
  },
  {
    id: "cmp_abs_box_100x60x25_01",
    name: "Caja ABS 100x60x25 mm",
    description: "Gabinete plástico para proteger circuitos terminados en aplicaciones domésticas e industriales ligeras.",
    mpn: "1591B",
    aliases: ["caja abs", "project box", "gabinete electronica"],
    family: "enclosure",
    confidenceScore: 75,
    rawPayload: {
      logic_level: "N/A",
      voltage: "N/A",
      interface: ["Mechanical"],
      current_draw_ma: 0,
      package: "Enclosure"
    }
  }
];

const compatibilityRules: SeedRule[] = [
  {
    id: "rule_logic_5v_to_3v3_warning_01",
    name: "Controlador 5V hacia GPIO 3.3V",
    ruleType: "logic_level",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "controller.logic_level == '5V' && part.logic_level == '3.3V'",
      description_es: "Si el controlador trabaja a 5V y el pin del componente es 3.3V, usa adaptación de nivel para evitar daño.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_voltage_out_of_range_conflict_01",
    name: "Voltaje fuera de rango del componente",
    ruleType: "voltage_range",
    statusOnFail: CompatibilityStatus.CONFLICT,
    expression: {
      condition: "controller.voltage < part.min_voltage || controller.voltage > part.max_voltage",
      description_es: "El voltaje de operación está fuera del rango del componente y puede provocar falla inmediata.",
      severity: "CONFLICT"
    }
  },
  {
    id: "rule_logic_3v3_to_5v_only_conflict_01",
    name: "Controlador 3.3V a módulo solo 5V",
    ruleType: "logic_level",
    statusOnFail: CompatibilityStatus.CONFLICT,
    expression: {
      condition: "controller.logic_level == '3.3V' && part.family == 'relay' && part.logic_level in ['5V-only','5V']",
      description_es: "Un GPIO de 3.3V no debe manejar de forma directa un módulo de relay de entrada 5V sin etapa de adaptación/transistor.",
      severity: "CONFLICT"
    }
  },
  {
    id: "rule_l298n_logic_warning_01",
    name: "L298N requiere lógica cercana a 5V",
    ruleType: "logic_level",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "part.mpn == 'L298N' && controller.logic_level == '3.3V'",
      description_es: "Con ESP32 a 3.3V, las entradas IN del L298N pueden no activarse de forma confiable sin adaptación.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_mq2_heater_5v_warning_01",
    name: "MQ-2 requiere calentador a 5V",
    ruleType: "power_budget",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "part.mpn == 'MQ-2' && supply.voltage < 5",
      description_es: "El MQ-2 necesita su calentador a 5V; alimentarlo con 3.3V produce lecturas inestables.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_i2c_address_conflict_warning_01",
    name: "Conflicto de dirección I2C",
    ruleType: "interface",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "bus.i2c.duplicate_address == true",
      description_es: "Hay dos dispositivos I2C con la misma dirección; cambia jumpers o dirección para evitar colisión.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_spi_cs_conflict_warning_01",
    name: "Conflicto de bus SPI sin CS dedicado",
    ruleType: "interface",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "bus.spi.devices > 1 && bus.spi.cs_pins < bus.spi.devices",
      description_es: "Cada periférico SPI debe tener su propio pin CS, de lo contrario hay conflicto de comunicación.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_lm7805_min_input_conflict_01",
    name: "LM7805 necesita mínimo 7V de entrada",
    ruleType: "voltage_range",
    statusOnFail: CompatibilityStatus.CONFLICT,
    expression: {
      condition: "part.mpn == 'LM7805CT' && supply.input_voltage < 7",
      description_es: "Con menos de 7V en entrada, el LM7805 entra en dropout y no regula a 5V.",
      severity: "CONFLICT"
    }
  },
  {
    id: "rule_ams1117_min_input_conflict_01",
    name: "AMS1117-3.3 necesita mínimo 4.75V",
    ruleType: "voltage_range",
    statusOnFail: CompatibilityStatus.CONFLICT,
    expression: {
      condition: "part.mpn == 'AMS1117-3.3' && supply.input_voltage < 4.75",
      description_es: "El AMS1117-3.3 requiere margen de entrada; por debajo de 4.75V no entrega 3.3V estable.",
      severity: "CONFLICT"
    }
  },
  {
    id: "rule_smd_on_breadboard_warning_01",
    name: "Paquete SMD en BOM de protoboard",
    ruleType: "package",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "bom.uses_breadboard == true && part.package in ['SOT-223','SOIC','QFN','LGA']",
      description_es: "El componente SMD no es directo para protoboard; considera adaptador o versión DIP/módulo.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_ds18b20_pullup_warning_01",
    name: "DS18B20 requiere pull-up 4.7kΩ",
    ruleType: "interface",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "part.mpn == 'DS18B20' && bus.one_wire.pullup_ohms != 4700",
      description_es: "El bus 1-Wire del DS18B20 necesita resistencia pull-up de 4.7kΩ para lecturas estables.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_mpu6050_address_warning_01",
    name: "MPU-6050 dirección I2C depende de AD0",
    ruleType: "interface",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "part.mpn == 'MPU-6050' && bus.i2c.address_not_defined == true",
      description_es: "Define AD0 en el MPU-6050 para fijar 0x68 u 0x69 y evitar conflicto en I2C.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_hcsr04_echo_5v_warning_01",
    name: "HC-SR04 ECHO sale a 5V",
    ruleType: "logic_level",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "part.mpn == 'HC-SR04' && controller.logic_level == '3.3V'",
      description_es: "El pin ECHO del HC-SR04 entrega 5V; usa divisor o level shifter para proteger GPIO de ESP32.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_l298n_current_budget_warning_01",
    name: "Presupuesto de corriente en L298N",
    ruleType: "power_budget",
    statusOnFail: CompatibilityStatus.WARNING,
    expression: {
      condition: "driver.mpn == 'L298N' && motors.total_current_a > 2.0",
      description_es: "La suma de corriente de motores excede 2A en L298N; habrá sobrecalentamiento y caída de rendimiento.",
      severity: "WARNING"
    }
  },
  {
    id: "rule_hlk_pm01_mains_conflict_01",
    name: "HLK-PM01 trabaja con red AC",
    ruleType: "power_budget",
    statusOnFail: CompatibilityStatus.CONFLICT,
    expression: {
      condition: "part.mpn == 'HLK-PM01' && assembly.breadboard_direct == true",
      description_es: "El HLK-PM01 maneja tensión de red AC; no debe conectarse directo en protoboard sin aislamiento.",
      severity: "CONFLICT"
    }
  }
];

async function seedComponents(): Promise<void> {
  for (const component of components) {
    await prisma.component.upsert({
      where: { id: component.id },
      create: {
        id: component.id,
        name: component.name,
        description: component.description,
        mpn: component.mpn,
        aliases: component.aliases,
        family: component.family,
        verificationStatus: VerificationState.VERIFIED_RECENT,
        confidenceScore: component.confidenceScore,
        rawPayload: component.rawPayload
      },
      update: {
        name: component.name,
        description: component.description,
        mpn: component.mpn,
        aliases: component.aliases,
        family: component.family,
        verificationStatus: VerificationState.VERIFIED_RECENT,
        confidenceScore: component.confidenceScore,
        rawPayload: component.rawPayload
      }
    });
  }
}

async function seedCompatibilityRules(): Promise<void> {
  for (const rule of compatibilityRules) {
    await prisma.compatibilityRule.upsert({
      where: { id: rule.id },
      create: {
        id: rule.id,
        name: rule.name,
        ruleType: rule.ruleType,
        statusOnFail: rule.statusOnFail,
        expression: JSON.stringify(rule.expression),
        active: true
      },
      update: {
        name: rule.name,
        ruleType: rule.ruleType,
        statusOnFail: rule.statusOnFail,
        expression: JSON.stringify(rule.expression),
        active: true
      }
    });
  }
}

async function main() {
  await seedComponents();
  await seedCompatibilityRules();

  console.log(JSON.stringify({
    event: "seed_complete",
    componentsSeeded: components.length,
    compatibilityRulesSeeded: compatibilityRules.length
  }));
}

main()
  .catch((error) => {
    console.error("seed_failed", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
