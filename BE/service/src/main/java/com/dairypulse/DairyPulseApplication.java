package com.dairypulse;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class DairyPulseApplication {

    public static void main(String[] args) {
        SpringApplication.run(DairyPulseApplication.class, args);
    }
}
