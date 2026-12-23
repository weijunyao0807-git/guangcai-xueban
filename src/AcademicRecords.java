package school.local.keban;

import java.io.IOException;

/** Coordinates one private academic snapshot and migration from the old encrypted file.
 * Credentials never use this class. The viewer validates and sanitizes legacy JSON
 * before asking to save it with the new storage format.
 */
final class AcademicRecords {
    interface Snapshot {
        boolean exists();
        String load() throws Exception;
        void save(String value) throws Exception;
        void wipe() throws Exception;
    }
    private final Snapshot local, legacy;
    AcademicRecords(Snapshot local, Snapshot legacy) {
        this.local=local; this.legacy=legacy;
    }
    String read() throws Exception {
        if(local.exists()) {
            try {
                String data=local.load();
                if(data.isEmpty())throw new IOException("empty snapshot");
                // Retry cleanup if an earlier verified save was interrupted.
                return (legacy.exists()?"legacy:":"data:")+data;
            } catch(Exception e) {
                // If verification failed during migration, the old file has not been removed.
                if(!legacy.exists())throw e;
            }
        }
        if(!legacy.exists())return "empty";
        String data=legacy.load();
        if(data.isEmpty())throw new IOException("empty legacy snapshot");
        return "legacy:"+data;
    }
    void save(String value) throws Exception {
        local.save(value);
        if(!value.equals(local.load()))throw new IOException("save verification");
        // Never remove the only usable copy until the new private file has been verified.
        if(legacy.exists())legacy.wipe();
    }
    void wipe() throws Exception {
        try{legacy.wipe();}finally{local.wipe();}
    }
}
