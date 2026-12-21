type SourceObject = {
	type: "source";
	layout: string;
	url: string;
	devSlug: string;
	inputFilePath: string;
	outputFilePath: string;
	content: string;
	mimeType: string;
	fileExtension: string;
};
type AssetsObject = {
	type: "assets";
	url: string;
	devSlug: string;
	content: Uint8Array<ArrayBufferLike>;
	inputFilePath: string;
	outputFilePath: string;
	mimeType: string;
	fileExtension: string;
};
type ScriptObject = {
	type: "script";
	url: string;
	devSlug: string;
	inputFilePath: string;
	outputFilePath: string;
	content: string;
	mimeType: string;
	fileExtension: string;
};
type MapObject = {
	type: "map";
	outputFilePath: string;
	content: string;
};

type TreeNode = SourceObject | AssetsObject | ScriptObject | MapObject;

type Tree = TreeNode[];

export type {
	AssetsObject,
	MapObject,
	ScriptObject,
	SourceObject,
	Tree,
	TreeNode,
};
