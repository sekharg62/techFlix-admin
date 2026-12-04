import React, { useState } from 'react';
import {
  DataGrid,
  GridToolbarContainer,
  GridToolbarColumnsButton,
  GridToolbarFilterButton,
  GridToolbarExport,
  GridToolbarDensitySelector,
} from '@mui/x-data-grid';
import type { GridColDef, GridRowsProp, GridFilterModel, GridPaginationModel, GridRowParams } from '@mui/x-data-grid';
import {
  Box,
  Paper,
  InputBase,
  IconButton,
  Typography,
  Chip,
  Tooltip,
  useTheme,
  alpha,
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  SearchOff as SearchOffIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';

/** Backend paging: the grid shows one page that the parent fetched. */
export interface ServerPagination {
  rowCount: number;
  paginationModel: GridPaginationModel;
  onPaginationModelChange: (model: GridPaginationModel) => void;
}

export interface CustomDataTableProps {
  rows: GridRowsProp;
  columns: GridColDef[];
  loading?: boolean;
  title?: React.ReactNode;
  subtitle?: string;
  searchPlaceholder?: string;
  /** Max height of the grid (header stays put, rows scroll). 'auto' = fit the viewport. */
  height?: number | string;
  onRefresh?: () => void;
  checkboxSelection?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  /** Turns on backend paging (rows = current page only). */
  server?: ServerPagination;
  /** Controlled search (e.g. a debounced backend search). Without it the search filters loaded rows. */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  /** Extra controls in the header next to the search box (selects, date filters, reset…). */
  filters?: React.ReactNode;
  /** Rendered above the header (e.g. status tabs). */
  top?: React.ReactNode;
  /** Rendered between the header and the grid (e.g. an error alert). */
  banner?: React.ReactNode;
  /** Custom empty state; defaults to "No matching records found". */
  emptyState?: React.ReactNode;
  /** Text for the count badge; defaults to "N items". */
  countLabel?: (count: number) => string;
  rowHeight?: number;
  onRowClick?: (params: GridRowParams) => void;
}

const CustomNoRowsOverlay = () => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      gap: 1.5,
      color: 'text.secondary',
      py: 8,
    }}
  >
    <SearchOffIcon sx={{ fontSize: 52, opacity: 0.35, color: 'primary.main' }} />
    <Typography variant="h6" color="text.primary" sx={{ fontWeight: 600 }}>
      No matching records found
    </Typography>
    <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320, textAlign: 'center' }}>
      We couldn't find any results matching your search criteria. Try using different keywords.
    </Typography>
  </Box>
);

const CustomGridToolbar = () => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <GridToolbarContainer
      sx={{
        p: 1.5,
        px: 2.5,
        gap: 1,
        borderBottom: `1px solid ${isDarkMode ? alpha('#ffffff', 0.04) : alpha('#000000', 0.04)}`,
        '& .MuiButton-root': {
          color: 'text.secondary',
          fontSize: '0.875rem',
          fontWeight: 600,
          borderRadius: '4px',
          padding: '4px 10px',
          textTransform: 'none',
          '&:hover': {
            backgroundColor: isDarkMode ? alpha('#ffffff', 0.06) : alpha('#000000', 0.05),
            color: 'text.primary',
          },
        },
      }}
    >
      <GridToolbarColumnsButton />
      <GridToolbarFilterButton />
      <GridToolbarDensitySelector />
      <GridToolbarExport />
    </GridToolbarContainer>
  );
};

export const CustomDataTable: React.FC<CustomDataTableProps> = ({
  rows,
  columns,
  loading = false,
  title,
  subtitle,
  searchPlaceholder = 'Search across all columns...',
  height = 620,
  onRefresh,
  checkboxSelection = true,
  pageSize = 10,
  pageSizeOptions,
  server,
  searchValue,
  onSearchChange,
  filters,
  top,
  banner,
  emptyState,
  countLabel = (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
  rowHeight,
  onRowClick,
}) => {
  const theme = useTheme();
  const controlledSearch = onSearchChange !== undefined;
  const [localSearch, setLocalSearch] = useState('');
  const searchText = controlledSearch ? (searchValue ?? '') : localSearch;
  const [filterModel, setFilterModel] = useState<GridFilterModel>({
    items: [],
    quickFilterValues: [],
  });

  const setSearch = (value: string) => {
    if (controlledSearch) {
      onSearchChange(value);
      return;
    }
    setLocalSearch(value);
    setFilterModel((prev) => ({
      ...prev,
      quickFilterValues: value.trim() ? value.trim().split(/\s+/) : [],
    }));
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value);
  const handleClearSearch = () => setSearch('');

  const count = server ? server.rowCount : rows.length;
  // Grid grows with its rows up to this height, then only the body scrolls (sticky header).
  const isDarkMode = theme.palette.mode === 'dark';
  const maxHeight = height === 'auto' ? 'max(460px, calc(100vh - 160px))' : height;
  const headerBg = isDarkMode ? '#1f1f27' : '#eef0f4';
  const gridLine = isDarkMode ? alpha('#ffffff', 0.09) : alpha('#000000', 0.09);


  return (
    <Paper
      elevation={0}
      sx={{
        width: '100%',
        borderRadius: '6px',
        overflow: 'hidden',
        backgroundColor: isDarkMode ? '#121216' : '#ffffff',
        border: `1px solid ${isDarkMode ? alpha('#ffffff', 0.08) : alpha('#000000', 0.08)}`,
        boxShadow: isDarkMode
          ? '0 12px 32px -8px rgba(0, 0, 0, 0.5), 0 4px 12px -2px rgba(0, 0, 0, 0.3)'
          : '0 10px 30px -10px rgba(0, 0, 0, 0.08), 0 4px 12px -2px rgba(0, 0, 0, 0.03)',
        transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
      }}
    >
      {top}

      {/* Top Header & Search Toolbar */}
      <Box
        sx={{
          p: { xs: 2, sm: 2.5 },
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'center' },
          justifyContent: 'space-between',
          gap: 2,
          borderBottom: `1px solid ${isDarkMode ? alpha('#ffffff', 0.06) : alpha('#000000', 0.06)}`,
          background: isDarkMode
            ? 'linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0) 100%)'
            : 'linear-gradient(180deg, rgba(0,0,0,0.01) 0%, rgba(0,0,0,0) 100%)',
        }}
      >
        {/* Title & Count Badge */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', minWidth: 0, flexShrink: 0 }}>
          {title && (
            <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
              {title}
            </Typography>
          )}
          {subtitle && (
            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
              {subtitle}
            </Typography>
          )}
          <Chip
            label={countLabel(count)}
            size="small"
            sx={{
              fontWeight: 600,
              fontSize: '0.8rem',
              backgroundColor: isDarkMode ? alpha(theme.palette.primary.main, 0.15) : alpha(theme.palette.primary.main, 0.08),
              color: theme.palette.primary.main,
              border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
              borderRadius: '999px',
            }}
          />
        </Box>

        {/* Search Bar & Action Buttons */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            flexWrap: filters ? 'wrap' : { xs: 'wrap', sm: 'nowrap' },
            justifyContent: { md: 'flex-end' },
            width: { xs: '100%', md: 'auto' },
            minWidth: 0,
          }}
        >
          {/* Custom Search Input */}
          <Box
            sx={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              flexGrow: 1,
              minWidth: { xs: '100%', sm: 280, md: filters ? 320 : 340 },
              maxWidth: filters ? { md: 420 } : undefined,
              height: 42,
              backgroundColor: isDarkMode ? alpha('#ffffff', 0.05) : alpha('#000000', 0.03),
              border: `1px solid ${searchText
                  ? theme.palette.primary.main
                  : isDarkMode
                    ? alpha('#ffffff', 0.12)
                    : alpha('#000000', 0.12)
                }`,
              borderRadius: '6px',
              px: 1.5,
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                borderColor: searchText
                  ? theme.palette.primary.main
                  : isDarkMode
                    ? alpha('#ffffff', 0.25)
                    : alpha('#000000', 0.25),
                backgroundColor: isDarkMode ? alpha('#ffffff', 0.07) : alpha('#000000', 0.04),
              },
              '&:focus-within': {
                borderColor: theme.palette.primary.main,
                boxShadow: `0 0 0 3px ${alpha(theme.palette.primary.main, 0.2)}`,
                backgroundColor: isDarkMode ? alpha('#ffffff', 0.08) : '#ffffff',
              },
            }}
          >
            <SearchIcon
              sx={{
                fontSize: 20,
                mr: 1,
                color: searchText ? theme.palette.primary.main : 'text.secondary',
                transition: 'color 0.2s ease',
              }}
            />
            <InputBase
              placeholder={searchPlaceholder}
              value={searchText}
              onChange={handleSearchChange}
              fullWidth
              sx={{
                fontSize: '0.95rem',
                fontWeight: 500,
                color: 'text.primary',
                '& input::placeholder': {
                  color: 'text.secondary',
                  opacity: 0.7,
                },
              }}
            />
            {searchText && (
              <IconButton
                size="small"
                onClick={handleClearSearch}
                sx={{
                  p: 0.5,
                  color: 'text.secondary',
                  '&:hover': {
                    color: 'text.primary',
                    backgroundColor: isDarkMode ? alpha('#ffffff', 0.1) : alpha('#000000', 0.08),
                  },
                }}
              >
                <ClearIcon sx={{ fontSize: 16 }} />
              </IconButton>
            )}
          </Box>

          {filters}

          {/* Optional Refresh button */}
          {onRefresh && (
            <Tooltip title="Refresh data">
              <IconButton
                onClick={onRefresh}
                sx={{
                  height: 42,
                  width: 42,
                  borderRadius: '6px',
                  border: `1px solid ${isDarkMode ? alpha('#ffffff', 0.1) : alpha('#000000', 0.1)}`,
                  backgroundColor: isDarkMode ? alpha('#ffffff', 0.03) : alpha('#000000', 0.02),
                  '&:hover': {
                    backgroundColor: isDarkMode ? alpha('#ffffff', 0.08) : alpha('#000000', 0.05),
                    borderColor: theme.palette.primary.main,
                    color: theme.palette.primary.main,
                  },
                }}
              >
                <RefreshIcon sx={{ fontSize: 20 }} />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>

      {banner}

      {/* Main DataGrid */}
      <Box sx={{ display: 'flex', flexDirection: 'column', maxHeight, width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={loading}
          columnHeaderHeight={52}
          showColumnVerticalBorder
          showCellVerticalBorder
          rowHeight={rowHeight}
          onRowClick={onRowClick}
          {...(server
            ? {
                paginationMode: 'server' as const,
                rowCount: server.rowCount,
                paginationModel: server.paginationModel,
                onPaginationModelChange: server.onPaginationModelChange,
                disableColumnMenu: true,
              }
            : {
                filterModel,
                onFilterModelChange: (newModel: GridFilterModel) => setFilterModel(newModel),
                initialState: { pagination: { paginationModel: { page: 0, pageSize } } },
              })}
          slots={{
            toolbar: CustomGridToolbar,
            noRowsOverlay: emptyState ? () => <>{emptyState}</> : CustomNoRowsOverlay,
          }}
          pageSizeOptions={pageSizeOptions ?? (server ? [10, 25, 50, 100] : [5, 10, 25, 50])}
          checkboxSelection={checkboxSelection}
          disableRowSelectionOnClick
          sx={{
            '& .MuiDataGrid-overlayWrapper': { minHeight: 280 },
            border: 'none',
            fontFamily: 'inherit',
            '--DataGrid-rowBorderColor': gridLine,
            '& .MuiDataGrid-withBorderColor': { borderColor: gridLine },
            '& .MuiDataGrid-cell': {
              display: 'flex !important',
              alignItems: 'center !important',
              fontSize: '0.95rem',
              color: 'text.primary',
              '&:focus, &:focus-within': {
                outline: 'none !important',
              },
            },
            // Header: own background so it reads as a header; stays fixed while rows scroll
            '& .MuiDataGrid-columnHeaders, & .MuiDataGrid-columnHeader, & .MuiDataGrid-filler, & .MuiDataGrid-scrollbarFiller--header':
              { backgroundColor: `${headerBg} !important` },
            // Stronger line under the header (drawn on the header cells, which the grid already sizes for)
            '& .MuiDataGrid-columnHeader, & .MuiDataGrid-filler--header, & .MuiDataGrid-columnHeaders .MuiDataGrid-filler': {
              borderBottomColor: `${isDarkMode ? alpha('#ffffff', 0.2) : alpha('#000000', 0.18)} !important`,
            },
            '& .MuiDataGrid-columnHeaderTitle': {
              fontWeight: 700,
              fontSize: '0.82rem',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: isDarkMode ? alpha('#ffffff', 0.85) : alpha('#000000', 0.75),
            },
            // Column dividers double as the drag handle for resizing
            '& .MuiDataGrid-columnSeparator': {
              color: isDarkMode ? alpha('#ffffff', 0.22) : alpha('#000000', 0.2),
              '&:hover, &.MuiDataGrid-columnSeparator--resizing': { color: theme.palette.primary.main },
            },
            '& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within': {
              outline: 'none !important',
            },
            '& .MuiDataGrid-row': {
              cursor: onRowClick ? 'pointer' : undefined,
              transition: 'background-color 0.15s ease',
              '&:hover': {
                backgroundColor: isDarkMode
                  ? alpha(theme.palette.primary.main, 0.06)
                  : alpha(theme.palette.primary.main, 0.03),
              },
              '&.Mui-selected': {
                backgroundColor: isDarkMode
                  ? alpha(theme.palette.primary.main, 0.12)
                  : alpha(theme.palette.primary.main, 0.07),
                '&:hover': {
                  backgroundColor: isDarkMode
                    ? alpha(theme.palette.primary.main, 0.16)
                    : alpha(theme.palette.primary.main, 0.1),
                },
              },
            },
            '& .MuiCheckbox-root': {
              color: isDarkMode ? alpha('#ffffff', 0.3) : alpha('#000000', 0.3),
              '&.Mui-checked': {
                color: theme.palette.primary.main,
              },
            },
            '& .MuiDataGrid-footerContainer': {
              borderTop: `1px solid ${isDarkMode ? alpha('#ffffff', 0.08) : alpha('#000000', 0.08)}`,
              backgroundColor: isDarkMode ? alpha('#ffffff', 0.01) : alpha('#000000', 0.01),
            },
            '& .MuiTablePagination-root': {
              color: 'text.secondary',
            },
            '& .MuiTablePagination-selectIcon': {
              color: 'text.secondary',
            },
          }}
        />
      </Box>
    </Paper>
  );
};

