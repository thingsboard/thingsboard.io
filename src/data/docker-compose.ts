import { PE_FULL_VER } from '@data/versions';

interface ComposeValues {
	version: string;
	password: string;
	/** Host side of the port, with the bind address if there is one. */
	uiPort: string;
	integrationsPort: string;
	/** Goes before the other device ports: empty, or a bind address with a colon. */
	deviceBind: string;
	volumePrefix: string;
	/** A line for people who edit the file themselves. The installer rewrites its file, so a key there would be lost. */
	licenseHint: string;
	/** The `ports` lines of a service that only other containers need. */
	internalPort: (port: number) => string;
}

/** ThingsBoard on one server with PostgreSQL and the in-memory queue. */
const inMemoryCompose = (v: ComposeValues) => `services:
  postgres:
    restart: always
    image: "postgres:18"
${v.internalPort(5432)}    environment:
      POSTGRES_DB: thingsboard
      POSTGRES_PASSWORD: ${v.password}
    volumes:
      - postgres-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d thingsboard"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s
  thingsboard:
    restart: always
    image: "thingsboard/tb-node:${v.version}"
    ports:
      - "${v.uiPort}:8080"
      - "${v.deviceBind}1883:1883"
      - "${v.deviceBind}8883:8883"
      - "${v.integrationsPort}:9090"
      - "${v.deviceBind}7070:7070"
      - "${v.deviceBind}5683-5688:5683-5688/udp"
    logging:
      driver: "json-file"
      options:
        max-size: "100m"
        max-file: "10"
    environment:
      TB_SERVICE_ID: tb-node
${v.licenseHint}      TB_LICENSE_INSTANCE_DATA_FILE: /data/license.data
      REPORTS_SERVER_ENDPOINT_URL: http://tb-web-report:8383
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/thingsboard
      SPRING_DATASOURCE_PASSWORD: ${v.password}
      # Pre-configured for optional Trendz Analytics integration
      DEFAULT_TRENDZ_URL: http://trendz:8888
      DEFAULT_TB_URL: http://thingsboard:8080
    volumes:
      - license-data:/data
    depends_on:
      postgres:
        condition: service_healthy
  tb-web-report:
    restart: always
    image: "thingsboard/tb-web-report:${v.version}"
${v.internalPort(8383)}    depends_on:
      - thingsboard
    environment:
      HTTP_BIND_ADDRESS: 0.0.0.0
      HTTP_BIND_PORT: 8383
      LOGGER_LEVEL: info
      LOG_FOLDER: logs
      LOGGER_FILENAME: tb-web-report-%DATE%.log
      DOCKER_MODE: true
      DEFAULT_PAGE_NAVIGATION_TIMEOUT: 120000
      DASHBOARD_IDLE_WAIT_TIME: 3000
      USE_NEW_PAGE_FOR_REPORT: true
volumes:
  postgres-data:
    name: ${v.volumePrefix}-postgres-data
    driver: local
  license-data:
    name: ${v.volumePrefix}-license-data
    driver: local`;

/** The file of the manual steps in the Docker installation guide. */
export const inMemoryYaml = inMemoryCompose({
	version: PE_FULL_VER,
	password: 'postgres',
	uiPort: '8080',
	integrationsPort: '9090',
	deviceBind: '',
	volumePrefix: 'tb',
	licenseHint: '      # TB_LICENSE_SECRET: PUT_YOUR_LICENSE_SECRET_HERE\n',
	internalPort: (port) => `    ports:\n      - "${port}"\n`,
});

/** The file that the one-line installer writes. Its values come from the `.env` next to it. */
export const installerYaml = `# Written by the ThingsBoard installer on every run. Put your changes into
# docker-compose.override.yml, and settings into .env.
name: tb-installer
${inMemoryCompose({
	version: '${TB_VERSION}',
	password: '${TB_POSTGRES_PASSWORD}',
	uiPort: '${TB_UI_BIND}:${TB_UI_PORT}',
	integrationsPort: '${TB_DEVICE_BIND}:${TB_INTEGRATIONS_PORT}',
	deviceBind: '${TB_DEVICE_BIND}:',
	volumePrefix: 'tb-installer',
	licenseHint: '',
	internalPort: () => '',
})}`;
