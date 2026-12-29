-- Une copie d'examen fait souvent 16 à 20 pages : la limite passe de 12 à 24.
alter table public.teach_attempts drop constraint if exists teach_attempts_file_paths_check;
alter table public.teach_attempts add constraint teach_attempts_file_paths_check check (cardinality(file_paths) between 1 and 24);
