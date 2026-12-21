#[derive(Debug, Clone)]
pub enum TreeNode {
    Source {
        layout: String,
        url: String,
        dev_slug: String,
        input_file_path: String,
        output_file_path: String,
        content: String,
        mime_type: String,
        file_extension: String,
    },
    Script {
        url: String,
        dev_slug: String,
        input_file_path: String,
        output_file_path: String,
        content: String,
        mime_type: String,
        file_extension: String,
    },
    Assets {
        url: String,
        dev_slug: String,
        input_file_path: String,
        output_file_path: String,
        content: Vec<u8>,
        mime_type: String,
        file_extension: String,
    },
    Map {
        output_file_path: String,
        content: String,
    },
}
