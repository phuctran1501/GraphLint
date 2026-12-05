import { parentPort } from 'node:worker_threads';
import type { AnalysisProgressEvent } from '@shared/types';

// Thông điệp yêu cầu gửi vào tiến trình Worker phân tích mã nguồn
export interface WorkerRequest {
  type: 'ping' | 'scan';
  requestId: string;
}

// Thông điệp phản hồi từ tiến trình Worker gửi về tiến trình Main
export type WorkerResponse =
  | { type: 'pong'; requestId: string }
  | { type: 'progress'; requestId: string; payload: AnalysisProgressEvent }
  | { type: 'error'; requestId: string; message: string };

// Khởi tạo bộ lắng nghe thông điệp cho Worker Thread khi chạy độc lập
if (parentPort) {
  parentPort.on('message', (message: WorkerRequest) => {
    if (message.type === 'ping') {
      const response: WorkerResponse = {
        type: 'pong',
        requestId: message.requestId
      };
      parentPort?.postMessage(response);
      return;
    }

    const response: WorkerResponse = {
      type: 'error',
      requestId: message.requestId,
      message: 'Bộ phân tích AST sẽ được kích hoạt trong tác vụ tiếp theo'
    };
    parentPort?.postMessage(response);
  });
}
