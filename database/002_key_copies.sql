CREATE TABLE IF NOT EXISTS project_api_key_copies (
  key_id INT UNSIGNED PRIMARY KEY,
  sealed VARBINARY(160) NOT NULL,
  CONSTRAINT fk_copy_key FOREIGN KEY (key_id) REFERENCES project_api_keys(id) ON DELETE CASCADE
) ENGINE=InnoDB;
