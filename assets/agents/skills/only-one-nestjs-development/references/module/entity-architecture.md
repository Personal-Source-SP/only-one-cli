# Entity Architecture (TypeORM)

## Responsibilities & Location

Entities map domain persistence models to database tables, columns, indexes, and relations.

> [!NOTE]
> Entity guidelines in this document focus specifically on **TypeORM** (using decorators from `typeorm` such as `@Entity`, `@Column`, `@ManyToOne`, `@OneToMany`, `@Index`, etc.).

- **Location**: `src/modules/<feature>/entities/<noun>.entity.ts`

## Code Example

```ts
import { AutoMap } from '@automapper/classes';
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, Unique } from 'typeorm';

import { AbstractEntity } from '@/common/entities';

import { FeatureStatusEnum } from '../enums';

@Entity({ name: 'features', synchronize: false })
@Unique(['code'])
export class FeatureEntity extends AbstractEntity {
    @Column({ length: 100 })
    @AutoMap()
    code: string;

    @Column({ default: true })
    @AutoMap()
    enabled: boolean;

    @Column({ type: 'varchar', length: 30 })
    @AutoMap(() => String)
    status: FeatureStatusEnum;

    @Column({ type: 'timestamptz', nullable: true })
    @AutoMap(() => Date)
    lastSyncedAt?: Date | null;

    @Column({ type: 'uuid', nullable: true })
    @Index()
    @AutoMap()
    categoryId?: string | null;

    @ManyToOne(() => CategoryEntity, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'category_id' })
    category?: CategoryEntity | null;

    @OneToMany(() => FeatureItemEntity, (item) => item.feature)
    items?: FeatureItemEntity[];
}
```

## Guidelines & Rules

- ✅ **Inheritance & Naming Conventions**:
  - Extend `AbstractEntity` from `@/common/entities` (extends TypeORM `BaseEntity`, defines `@PrimaryColumn({ type: 'uuid', default: () => 'public.uuidv7()' }) id`, `createdAt`, `updatedAt`, `createdBy`, `updatedBy`, `deletedBy`, and `@DeleteDateColumn({ type: 'timestamp with time zone', nullable: true }) deletedAt`).
  - Do **not** use definite assignment assertions (`!`) on entity properties.
  - Use `PascalCase` for entity class names (`FeatureEntity`), `camelCase` for property names, and `snake_case` for database table/column names.
  - Entity names must reflect the Ubiquitous Language of the domain context; avoid generic names like `DataEntity` or `ItemEntity`.
- ✅ **Property Ordering**: Required scalar fields -> Nullable scalar fields -> Relations.
- ✅ **Data Types & Constraints**:
  - Explicitly declare `length` for every `string` column (e.g., code `length: 100`, name `length: 255`). Use `type: 'text'` for unbounded string content.
  - Define database-level unique constraints and partial indexes for race-condition-sensitive columns.
- ✅ **AutoMapper Decorators**:
  - Annotate `@AutoMap()` on scalar properties that map to DTOs.
  - For enum columns (`type: 'varchar', length: 30`), annotate `@AutoMap(() => String)`.
  - For nullable `timestamptz` columns, type as `Date | null` and annotate `@AutoMap(() => Date)`.
  - By default, do **not** annotate relations with `@AutoMap()`.
  - For `ManyToOne` relations: Declare an explicit foreign key column (`@Column({ type: 'uuid', nullable: true })`, `@Index()`, `@AutoMap()`) paired with `@JoinColumn({ name: '<fk>_id' })` on the relation instead of a getter.
  - For `OneToMany` collections: Annotate `@AutoMap(() => [ChildDto])` only when the API contract explicitly mandates serialized nested items.
- ✅ **Relation Invariants**:
  - **`ManyToOne` (Owning Side)**: Current table stores the foreign key column. Specify appropriate `onDelete` (`CASCADE`, `SET NULL`, or `RESTRICT`).
  - **`OneToMany` (Inverse Side)**:
    - Type as optional array `items?: ChildEntity[]`.
    - Explicitly map to the reciprocal `ManyToOne` property: `@OneToMany(() => ChildEntity, (child) => child.parent)`.
    - Set `cascade: true` only when child entities share the parent lifecycle.
    - In Services / Mapping Profiles: Load relations explicitly via `relations` option or QueryBuilder `leftJoinAndSelect` to avoid undefined access or N+1 query loops.
  - **`ManyToMany`**: Use only when the junction table contains no business attributes. If the join table requires attributes (e.g., `createdAt`, `status`, `sortOrder`), model it as a dedicated join entity with two `ManyToOne` relations.
  - **`OneToOne`**: Use only when the domain strictly enforces a single associated record. The owning side must declare `@JoinColumn()` to maintain a unique foreign key constraint.
- ❌ **No Responsibility Bleed**: Never expose entities as request/response DTOs, and never place controller/service HTTP logic inside entities.
- ❌ **Do Not Omit Database Constraints**: Never bypass DB-level Unique/Index constraints under the assumption that service layer validation is sufficient.
