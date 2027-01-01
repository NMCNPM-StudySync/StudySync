import { pool } from '../../config/db';
import { BaseRepository, type Queryable } from '../../shared/base-repository';
import {
  FixedEvent,
  type FixedEventKind,
  type FixedEventSource,
  type ImportedFileFormat,
  type ImportedFileStatus,
} from './events.entity';

const CREATE_MANY_CHUNK_SIZE = 500;

export interface UpdateFixedEventFields {
  title?: string;
  kind?: FixedEventKind;
  startsAt?: Date;
  endsAt?: Date;
  location?: string | null;
  notes?: string | null;
  recurringRuleId?: string | null;
}

export interface BusyIntervalRecord {
  userId: string;
  startsAt: Date;
  endsAt: Date;
}

export class FixedEventRepository extends BaseRepository<FixedEvent> {
  protected readonly tableName = 'fixed_events';

  protected toEntity(row: Record<string, unknown>): FixedEvent {
    return new FixedEvent({
      id: String(row.id),
      userId: String(row.user_id),
      title: String(row.title),
      kind: row.kind as FixedEventKind,
      startsAt: new Date(row.starts_at as string | Date),
      endsAt: new Date(row.ends_at as string | Date),
      location: (row.location as string | null) ?? null,
      notes: (row.notes as string | null) ?? null,
      source: row.source as FixedEventSource,
      recurringRuleId: (row.recurring_rule_id as string | null) ?? null,
      importedFileId: (row.imported_file_id as string | null) ?? null,
      createdAt: new Date(row.created_at as string | Date),
      updatedAt: new Date(row.updated_at as string | Date),
    });
  }

  /**
   * Truy vấn sự kiện của sinh viên giao nhau với khoảng thời gian [from, to).
   * Ràng buộc: starts_at < to AND ends_at > from.
   * Thứ tự tất định: starts_at ASC, ends_at ASC, id ASC.
   */
  public async findByUserIdAndRange(
    userId: string,
    from: Date,
    to: Date,
    db: Queryable,
  ): Promise<FixedEvent[]> {
    const res = await db.query(
      `SELECT * FROM ${this.tableName}
       WHERE user_id = $1
         AND starts_at < $3
         AND ends_at > $2
       ORDER BY starts_at ASC, ends_at ASC, id ASC`,
      [userId, from.toISOString(), to.toISOString()],
    );
    return res.rows.map((row) => this.toEntity(row as Record<string, unknown>));
  }

  /**
   * Truy vấn toàn bộ sự kiện cố định thuộc chính chủ (phục vụ xuất lịch scope=all theo BR-02).
   * Thứ tự tất định: starts_at ASC, ends_at ASC, id ASC.
   */
  public async findAllByUserId(userId: string, db: Queryable): Promise<FixedEvent[]> {
    const res = await db.query(
      `SELECT * FROM ${this.tableName}
       WHERE user_id = $1
       ORDER BY starts_at ASC, ends_at ASC, id ASC`,
      [userId],
    );
    return res.rows.map((row) => this.toEntity(row as Record<string, unknown>));
  }

  /**
   * Tìm sự kiện theo id và userId để đảm bảo quyền sở hữu dữ liệu.
   */
  public async findByIdAndUserId(
    id: string,
    userId: string,
    db: Queryable,
  ): Promise<FixedEvent | null> {
    const res = await db.query(
      `SELECT * FROM ${this.tableName}
       WHERE id = $1 AND user_id = $2
       LIMIT 1`,
      [id, userId],
    );
    if (!res.rows[0]) return null;
    return this.toEntity(res.rows[0] as Record<string, unknown>);
  }

  /**
   * Tìm các sự kiện của sinh viên trùng giờ với khoảng [startsAt, endsAt) theo BR-01.
   * Tiếp xúc mút (starts_at = endsAt hoặc ends_at = startsAt) không tính là trùng.
   */
  public async findOverlapping(
    userId: string,
    startsAt: Date,
    endsAt: Date,
    excludeEventId?: string,
    db: Queryable = pool,
  ): Promise<FixedEvent[]> {
    const res = await db.query(
      `SELECT * FROM ${this.tableName}
       WHERE user_id = $1
         AND starts_at < $3
         AND ends_at > $2
         AND ($4::uuid IS NULL OR id <> $4::uuid)
       ORDER BY starts_at ASC, id ASC`,
      [userId, startsAt.toISOString(), endsAt.toISOString(), excludeEventId ?? null],
    );
    return res.rows.map((row: unknown) => this.toEntity(row as Record<string, unknown>));
  }

  /**
   * Thêm mới một sự kiện cố định vào CSDL.
   */
  public async create(event: FixedEvent, db: Queryable): Promise<FixedEvent> {
    const res = await db.query(
      `INSERT INTO ${this.tableName} (
         id, user_id, title, kind, starts_at, ends_at, location, notes,
         source, recurring_rule_id, imported_file_id, created_at, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        event.id,
        event.userId,
        event.title,
        event.kind,
        event.startsAt.toISOString(),
        event.endsAt.toISOString(),
        event.location,
        event.notes,
        event.source,
        event.recurringRuleId,
        event.importedFileId,
        event.createdAt.toISOString(),
        event.updatedAt.toISOString(),
      ],
    );
    return this.toEntity(res.rows[0] as Record<string, unknown>);
  }

  /**
   * Lưu hàng loạt sự kiện cố định theo lô trong cùng một transaction để không vượt giới hạn tham số PostgreSQL.
   */
  public async createMany(events: FixedEvent[], db: Queryable): Promise<FixedEvent[]> {
    if (events.length === 0) return [];

    const inserted: FixedEvent[] = [];

    for (let offset = 0; offset < events.length; offset += CREATE_MANY_CHUNK_SIZE) {
      const chunk = events.slice(offset, offset + CREATE_MANY_CHUNK_SIZE);
      const valueClauses: string[] = [];
      const params: unknown[] = [];
      let pIdx = 1;

      for (const e of chunk) {
        valueClauses.push(
          `($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`,
        );
        params.push(
          e.id,
          e.userId,
          e.title,
          e.kind,
          e.startsAt.toISOString(),
          e.endsAt.toISOString(),
          e.location,
          e.notes,
          e.source,
          e.recurringRuleId,
          e.importedFileId,
          e.createdAt.toISOString(),
          e.updatedAt.toISOString(),
        );
      }

      const query = `
        INSERT INTO ${this.tableName} (
          id, user_id, title, kind, starts_at, ends_at, location, notes,
          source, recurring_rule_id, imported_file_id, created_at, updated_at
        ) VALUES ${valueClauses.join(', ')}
        RETURNING *
      `;

      const res = await db.query(query, params);
      for (const row of res.rows) {
        inserted.push(this.toEntity(row as Record<string, unknown>));
      }
    }

    return inserted;
  }

  /**
   * Cập nhật thông tin một sự kiện cố định.
   */
  public async update(
    id: string,
    userId: string,
    fields: UpdateFixedEventFields,
    db: Queryable,
  ): Promise<FixedEvent | null> {
    const setClauses: string[] = [];
    const params: unknown[] = [id, userId];

    if (fields.title !== undefined) {
      params.push(fields.title);
      setClauses.push(`title = $${params.length}`);
    }
    if (fields.kind !== undefined) {
      params.push(fields.kind);
      setClauses.push(`kind = $${params.length}`);
    }
    if (fields.startsAt !== undefined) {
      params.push(fields.startsAt.toISOString());
      setClauses.push(`starts_at = $${params.length}`);
    }
    if (fields.endsAt !== undefined) {
      params.push(fields.endsAt.toISOString());
      setClauses.push(`ends_at = $${params.length}`);
    }
    if (fields.location !== undefined) {
      params.push(fields.location);
      setClauses.push(`location = $${params.length}`);
    }
    if (fields.notes !== undefined) {
      params.push(fields.notes);
      setClauses.push(`notes = $${params.length}`);
    }
    if (fields.recurringRuleId !== undefined) {
      params.push(fields.recurringRuleId);
      setClauses.push(`recurring_rule_id = $${params.length}`);
    }

    if (setClauses.length === 0) {
      return this.findByIdAndUserId(id, userId, db);
    }

    setClauses.push(`updated_at = now()`);

    const query = `
      UPDATE ${this.tableName}
      SET ${setClauses.join(', ')}
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `;

    const res = await db.query(query, params);
    if (!res.rows[0]) return null;
    return this.toEntity(res.rows[0] as Record<string, unknown>);
  }

  /**
   * Xóa một sự kiện đơn lẻ theo id và userId.
   */
  public async deleteById(id: string, userId: string, db: Queryable): Promise<boolean> {
    const res = await db.query(`DELETE FROM ${this.tableName} WHERE id = $1 AND user_id = $2`, [
      id,
      userId,
    ]);
    return (res.rowCount ?? 0) > 0;
  }

  /**
   * Xóa toàn bộ chuỗi sự kiện lặp có cùng recurring_rule_id của người dùng và trả danh sách id đã xóa.
   */
  public async deleteByRecurringRuleId(
    recurringRuleId: string,
    userId: string,
    db: Queryable,
  ): Promise<string[]> {
    const res = await db.query(
      `DELETE FROM ${this.tableName} WHERE recurring_rule_id = $1 AND user_id = $2 RETURNING id`,
      [recurringRuleId, userId],
    );
    return res.rows.map((row) => String((row as Record<string, unknown>).id));
  }

  /**
   * Xóa toàn bộ sự kiện cố định thuộc một đợt nạp tệp của người dùng và trả danh sách id đã xóa.
   * Chỉ xóa các bản ghi khớp đồng thời imported_file_id và user_id.
   */
  public async deleteByImportedFileId(
    importedFileId: string,
    userId: string,
    db: Queryable,
  ): Promise<string[]> {
    const res = await db.query(
      `DELETE FROM ${this.tableName} WHERE imported_file_id = $1 AND user_id = $2 RETURNING id`,
      [importedFileId, userId],
    );
    return res.rows.map((row) => String((row as Record<string, unknown>).id));
  }

  /**
   * Phương thức bảo mật phục vụ liên module TV3 và TV4 theo quy định BR-02:
   * Tuyệt đối CHỈ TRUY VẤN và trả về 3 cột: user_id, starts_at, ends_at.
   */
  public async findBusyIntervals(
    userIds: string[],
    from: Date,
    to: Date,
    db: Queryable,
  ): Promise<BusyIntervalRecord[]> {
    if (userIds.length === 0) return [];

    const res = await db.query(
      `SELECT user_id, starts_at, ends_at FROM ${this.tableName}
       WHERE user_id = ANY($1::uuid[])
         AND starts_at < $3
         AND ends_at > $2
       ORDER BY starts_at ASC, ends_at ASC`,
      [userIds, from.toISOString(), to.toISOString()],
    );

    return res.rows.map((row) => ({
      userId: String(row.user_id),
      startsAt: new Date(row.starts_at as string | Date),
      endsAt: new Date(row.ends_at as string | Date),
    }));
  }
}

export interface ImportedFileHistoryRecord {
  id: string;
  fileName: string;
  fileFormat: ImportedFileFormat;
  fileSizeBytes: number;
  totalEvents: number;
  remainingEventsCount: number;
  status: ImportedFileStatus;
  createdAt: Date;
}

export class ImportedFileRepository {
  /**
   * Truy vấn tối đa `limit` đợt nhập tệp gần nhất của người dùng,
   * kèm số sự kiện hiện còn tồn tại trong bảng fixed_events.
   */
  public async findRecentByUserId(
    userId: string,
    limit: number,
    db: Queryable,
  ): Promise<ImportedFileHistoryRecord[]> {
    const res = await db.query(
      `SELECT
         f.id,
         f.file_name,
         f.file_format,
         f.file_size_bytes,
         f.total_events,
         f.status,
         f.created_at,
         COUNT(e.id)::int AS remaining_events_count
       FROM imported_files f
       LEFT JOIN fixed_events e
         ON e.imported_file_id = f.id
         AND e.user_id = f.user_id
       WHERE f.user_id = $1
       GROUP BY f.id
       ORDER BY f.created_at DESC, f.id DESC
       LIMIT $2`,
      [userId, limit],
    );

    return res.rows.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        fileName: String(r.file_name),
        fileFormat: r.file_format as ImportedFileFormat,
        fileSizeBytes: Number(r.file_size_bytes),
        totalEvents: Number(r.total_events),
        remainingEventsCount: Number(r.remaining_events_count ?? 0),
        status: r.status as ImportedFileStatus,
        createdAt: new Date(r.created_at as string | Date),
      };
    });
  }

  /**
   * Tìm và khóa dòng nhật ký tệp nạp theo id và userId trong transaction để chống xung đột khi hoàn tác đồng thời.
   */
  public async findByIdAndUserIdForUpdate(
    id: string,
    userId: string,
    db: Queryable,
  ): Promise<{ id: string; fileName: string } | null> {
    const res = await db.query(
      `SELECT id, file_name
       FROM imported_files
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [id, userId],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      fileName: String(row.file_name),
    };
  }

  /**
   * Xóa bản ghi nhật ký tệp nạp theo id và userId.
   */
  public async deleteByIdAndUserId(id: string, userId: string, db: Queryable): Promise<boolean> {
    const res = await db.query(`DELETE FROM imported_files WHERE id = $1 AND user_id = $2`, [
      id,
      userId,
    ]);
    return (res.rowCount ?? 0) > 0;
  }
}
