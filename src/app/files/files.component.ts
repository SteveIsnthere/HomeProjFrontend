import {Component, OnInit} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {env} from '../env';
import {FileSchema} from "./FileSchema";
import {MatListOption} from "@angular/material/list";
import {MainService} from "../service/main.service";

@Component({
  selector: 'app-files',
  templateUrl: './files.component.html',
  styleUrls: ['./files.component.css']
})
export class FilesComponent implements OnInit {
  files: FileSchema[] = [];
  filesToUpload: File[] = [];
  selectedFileIds: number[] = [];
  selectedOptions: MatListOption[] = [];
  finishedLoading: boolean = false;

  constructor(private http: HttpClient, private mainService: MainService) {
    this.mainService.reloadEvent.subscribe(() => {
      this.reload()
    })
  }

  ngOnInit(): void {
    this.reload();
  }

  reload() {
    this.getFileList();
  }

  triggerReloadEvent(){
    this.mainService.refresh();
  }

  onFileListSelectionChange(event: MatListOption[]) {
    this.selectedFileIds = event.map(option => option.value);
  }

  onFileToUploadSelected(event: any) {
    this.filesToUpload = event.target.files;
    this.uploadAll()
  }

  uploadAll() {
    if (this.filesToUpload.length === 0) {
      return;
    }

    for (const selectedFile of this.filesToUpload) {
      const formData = new FormData();
      formData.append('file', selectedFile);

      this.http.post<any>(env.apiEndPoint + '/files/upload', formData).subscribe(
        (response) => {
          this.getFileList();
          this.filesToUpload = [];
          console.log('File uploaded successfully:', response.filename);
        },
        (error) => {
          console.error('Error uploading file:', error);
        }
      );
    }
  }

  download(fileId: number) {
    this.http.get(env.apiEndPoint + '/files/download/' + fileId.toString(), {responseType: 'blob'}).subscribe(
      (response) => {
        this.selectedFileIds = this.selectedFileIds.filter(id => id !== fileId);
        const url = window.URL.createObjectURL(response);
        const a = document.createElement('a');
        a.href = url;
        // find the file name from variable files
        for (const file of this.files) {
          if (file.file_id === fileId) {
            a.download = file.file_name;
            break;
          }
        }
        a.click();
        window.URL.revokeObjectURL(url);
        if (this.selectedFileIds.length === 0) {
          this.selectedOptions = [];
        }
      },
      (error) => {
        console.error('Error downloading file:', error);
      }
    );
  }

  delete(fileId: number) {
    this.http.delete(env.apiEndPoint + '/files/delete/' + fileId.toString()).subscribe(
      () => {
        this.selectedFileIds = this.selectedFileIds.filter(id => id !== fileId);
        this.files = this.files.filter(file => file.file_id !== fileId);
      },
      (error) => {
        console.error('Error deleting file:', error);
      }
    );
  }

  deleteAll() {
    for (const fileId of this.selectedFileIds) {
      this.delete(fileId);
    }
  }

  downloadAll() {
    for (const fileId of this.selectedFileIds) {
      this.download(fileId);
    }
  }

  getFileList() {
    if (env.dummyDataMode) {
      this.files = [];
      for (let i = 0; i < 10; i++) {
        this.files.push({
          file_id: i,
          file_name: 'test.txt',
          user_id: 1,
          time_passed: '1 minute ago'
        });
      }
      return;
    }

    this.finishedLoading = false;
    this.http.get<FileSchema[]>(env.apiEndPoint + '/files/files').subscribe(
      (response) => {
        this.files = response;
        this.finishedLoading = true;
      },
      (error) => {
        console.error('Error retrieving file list:', error);
      }
    );
  }

  fileIcon(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase();

    if (ext === undefined) {
      return 'folder';
    }

    const iconMappings: { [key: string]: string[] } = {
      'description': ['txt', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'rtf', 'tex', 'csv', 'tsv'],
      'picture_as_pdf': ['pdf'],
      'image': ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'tiff', 'heif', 'heic', 'dng', 'bmp'],
      'movie': ['mp4', 'webm', 'ogg', 'mp3', 'wav', 'flac', 'aac', 'm4a', 'opus'],
      'archive': ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'zst', 'lz', 'lz4', 'lzo', 'z'],
      'build': ['exe', 'msi', 'deb', 'rpm', 'apk', 'appimage', 'dmg', 'pkg', 'jar', 'run', 'bin', 'sh', 'bat', 'vbs', 'cmd', 'com', 'gadget', 'wsf', 'app', 'vb', 'ps1', 'psm1', 'psd1', 'psc1', 'ps1xml', 'clixml', 'pssc', 'msh', 'msh1', 'msh2', 'mshxml', 'msh1xml', 'msh2xml', 'scf', 'lnk', 'inf', 'reg', 'appref-ms', 'ws'],
      'code': ['html', 'htm', 'xhtml', 'xml', 'css', 'js', 'ts', 'tsx', 'jsx', 'php', 'py', 'rb', 'java', 'c', 'cpp', 'h', 'hpp', 'cs', 'go', 'rs', 'swift', 'kt', 'dart', 'pl', 'sql', 'json', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'md', 'markdown', 'rst']
    };

    for (const icon in iconMappings) {
      if (iconMappings[icon].includes(ext)) {
        return icon;
      }
    }

    return 'folder';
  }
}
