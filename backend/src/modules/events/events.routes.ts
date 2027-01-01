import express, { Router } from 'express';
import { CalendarImportService } from './calendar-import.service';
import { EventController } from './events.controller';
import { FixedEventService } from './events.service';

export function createEventsRouter(
  service?: FixedEventService,
  importService?: CalendarImportService,
): Router {
  const router = Router();
  const controller = new EventController(service, importService);

  // Middleware đọc body nhị phân cho các endpoint nạp tệp (giới hạn 10MB để hỗ trợ tệp 5MB kèm multipart overhead)
  const rawFileParser = express.raw({
    type: ['text/calendar', 'text/csv', 'application/octet-stream', 'multipart/form-data', '*/*'],
    limit: '10mb',
  });

  // Endpoints lịch sử nạp tệp và hoàn tác (đặt trước /:eventId để tránh bắt nhầm param)
  router.get('/imports', controller.listImports);
  router.delete('/imports/:importedFileId', controller.rollbackImport);

  // Endpoints nạp tệp (đặt trước /:eventId để tránh bắt nhầm param)
  router.post('/import/ics', rawFileParser, controller.importIcs);
  router.post('/import/csv', rawFileParser, controller.importCsv);

  // Endpoints xuất lịch cá nhân ra tệp .ics và .csv (đặt trước /:eventId để tránh bắt nhầm param)
  router.get('/export/ics', controller.exportIcs);
  router.get('/export/csv', controller.exportCsv);

  // CRUD Sự kiện cố định
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/:eventId', controller.getById);
  router.patch('/:eventId', controller.update);
  router.delete('/:eventId', controller.delete);

  return router;
}

export const eventsRouter = createEventsRouter();
