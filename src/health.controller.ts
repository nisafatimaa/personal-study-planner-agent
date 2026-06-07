import { Controller, Get } from '@hazeljs/core';

@Controller('health')
export class HealthController {
  @Get()
  async health() {
    return {
      status: 'ok',
      service: 'hazeljs-personal-study-planner-agent',
      timestamp: new Date().toISOString(),
    };
  }
}
