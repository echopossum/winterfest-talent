import type { RowData } from '@tanstack/table-core';

declare module '@tanstack/table-core' {
	interface ColumnMeta<TData extends RowData, TValue> {
		/** Takes part in the filter but isn't shown as a column. */
		hidden?: boolean;
		/** Shown from the small breakpoint up; hidden on phones. */
		hiddenBelowSm?: boolean;
		/** Lets long text wrap, so the table fits a phone. */
		wrap?: boolean;
	}
}
