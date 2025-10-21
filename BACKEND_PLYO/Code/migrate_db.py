#!/usr/bin/env python3
"""
Database migration script to set up clean user table
"""

import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# Database connection parameters
DB_PARAMS = {
    'host': 'localhost',
    'database': 'plyo_ai',
    'user': 'Ikram_Gafai',
    'password': 'ikram2001'
}

def migrate_database():
    try:
        # Connect to database
        conn = psycopg2.connect(**DB_PARAMS)
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        
        with conn.cursor() as cur:
            # Drop existing users table if it exists
            cur.execute("DROP TABLE IF EXISTS users CASCADE")
            
            # Create users table with all required fields
            cur.execute("""
                CREATE TABLE users (
                    id SERIAL PRIMARY KEY,
                    full_name VARCHAR(200) NOT NULL,
                    email VARCHAR(100) UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    role VARCHAR(20) NOT NULL,
                    phone_full VARCHAR(32) NULL,
                    phone_local VARCHAR(32) NULL,
                    photo_url TEXT NULL,
                    country_code VARCHAR(10) DEFAULT '+' NULL,
                    dial_code VARCHAR(10) DEFAULT '1' NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
                )
            """)
            
            # Add index on email for faster lookups
            cur.execute("CREATE INDEX idx_users_email ON users(email)")
            
            print("✅ Users table created successfully with profile fields!")
            print("   - id (SERIAL PK)")
            print("   - full_name (VARCHAR(200))")
            print("   - email (VARCHAR(100) UNIQUE)")
            print("   - password_hash (TEXT)")
            print("   - role (VARCHAR(20))")
            print("   - phone_full (VARCHAR(32) NULL)")
            print("   - photo_url (TEXT NULL)")
            print("   - created_at (TIMESTAMP)")
            print("   - updated_at (TIMESTAMP)")
            
    except Exception as e:
        print(f"❌ Error creating users table: {e}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    migrate_database()
