using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;

namespace Motekey
{
    /// <summary>
    /// Puts a newer installer in place of this one. Windows does not let go of the files of a running program, but it does
    /// let us rename them. So the old ones step aside, and the new installer deletes them when it starts.
    /// </summary>
    static class Update
    {
        const string Exe = "motekey-installer.exe", New = ".motekey-new", Old = ".motekey-old";

        /// <summary>Returns the program to start. When anything goes wrong, the folder is left as it was.</summary>
        public static string Swap(string zip, string folder)
        {
            var names = new List<string>();
            var aside = new List<string>();
            var placed = new List<string>();
            try
            {
                using (var z = ZipFile.OpenRead(zip))
                    foreach (var e in z.Entries.Where(e => e.Name != ""))
                    {
                        if (e.Name != e.FullName || e.Name.IndexOfAny(new[] { '/', '\\', ':' }) >= 0) throw new InvalidDataException("a file in the zip is in a folder"); // ours are all side by side
                        names.Add(e.Name);
                        e.ExtractToFile(Path.Combine(folder, e.Name + New), true);
                    }
                if (!names.Contains(Exe)) throw new InvalidDataException("the zip has no installer");
                foreach (var name in names)
                {
                    var file = Path.Combine(folder, name);
                    File.Delete(file + Old);
                    if (File.Exists(file)) { File.Move(file, file + Old); aside.Add(file); }
                    File.Move(file + New, file);
                    placed.Add(file);
                }
                return Path.Combine(folder, Exe);
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is InvalidDataException)
            {
                foreach (var file in placed) Try(() => File.Delete(file));
                foreach (var file in aside) Try(() => File.Move(file + Old, file));
                foreach (var name in names) Try(() => File.Delete(Path.Combine(folder, name + New)));
                throw new Fail("MK-81", e is InvalidDataException ? e.Message : "could not replace the files: " + e.GetType().Name); // the message would name the person's folder
            }
        }

        /// <summary>Deletes what an update left behind. False while the old installer still holds on to it.</summary>
        public static bool Tidy(string folder)
        {
            foreach (var file in Directory.GetFiles(folder, "*" + Old).Concat(Directory.GetFiles(folder, "*" + New))) Try(() => File.Delete(file));
            return Directory.GetFiles(folder, "*" + Old).Length == 0;
        }

        static void Try(Action a)
        {
            try { a(); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
    }
}
