/**
 * split text into chunks for better AI processing
 * @param {string} text - full text to chunk
 * @param {number} chunkSize - traget sixe per chunk (in words)
 * @param {number} overlap - number of words to overlap between chunks
 * @return {array<{content: string, chunkIndex: number, pageNumber: number}>}
 */

import { query } from "express-validator";

export const chunkText = (text, chunkSize = 500, overlap = 50) => {
    if(!text || text.trim().length === 0) {
        return[];
    }

    //clean text while preserving paragraph structure
    const cleanedText = text
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .replace(/\n /g, '\n')
    .replace(/ \n/g, '\n')
    .trim();

    //try to split by paragraphs (single or double newlines)
    const paragraphs = cleanedText.split(/\n+/).filter(p => p.trim().length > 0);
    
    const chunks = [];
    let currentChunk = [];
    let currentWordCount = 0;
    let chunkIndex = 0;

    for (const paragraph of paragraphs) {
        const paragraphWords = paragraph.trim().split(/\s+/);
        const paragraphWordCount = paragraphWords.length;
        // If single paragraph exceeds chunk size, split it by words
       if (paragraphWordCount > chunkSize) {
          if (currentChunk.length > 0) {
            chunks.push({
                content: currentChunk.join('\n\n'),
                chunkIndex: chunkIndex++,
                pageNumber: 0
            });
            currentChunk = [];
            currentWordCount = 0;
}

// Split large paragraph into word-based chunks.
for (let i = 0; i < paragraphWords.length; i += (chunkSize - overlap)) {
    const chunkWords = paragraphWords.slice(i, i+chunkSize);
    chunks.push({
        content: chunkWords.join(' '),
        chunkIndex: chunkIndex++,
        pageNumber: 0
    });
    if (i + chunkSize >= paragraphWords.length) break;
    }
    continue;
}
//if adding this paragraph exceeds chunk size , save current chunk
if (currentWordCount + paragraphWordCount > chunkSize && currentChunk.length >0) {
    chunks.push({
        content: currentChunk.join('/n/n'),
        chunkIndex: chunkIndex++,
        pageNumber: 0
    });
    //create overlap from previous chunk
    const prevChunkText = currentChunk.join(' ');
    const prevWords = prevChunkText.split(/\s+/);
    const overlaPText = prevWords.slice(-Math.min(overlap, prevWords,length)).join(' ');

        currentChunk = [overlaPText, paragraph.trim()];
        currentWordCount = overlaPText.split(/\s+/).length + paragraphWordCount;
  } else {
    //add paragraph to cuerrent chunk
    currentChunk.push(paragraph.trim());
    currentWordCount += paragraphWordCount;
  }
}

 if (currentChunk.length >0) {
    chunks.push({
        content: currentChunk.join('\n\n'),
        chunkIndex: chunkIndex,
        pageNumber: 0 
    });
 }
 //fallback: if no chunk created ,split by words
 if(chunks.length === 0 && cleanedText.length >0) {
    const allWords = cleanedText.split(/\s+/);
    for(let i=0; i< allWords.length; i += (chunkSize - overlap)){
        const chunkWords = allWords.slice(i, i + chunkSize);
        chunks.push({
            content: chunkWords.join(' '),
            chunkIndex: chunkIndex++,
            pageNumber: 0 
        });
        if (i + chunkSize >= allWords.length) break;
    }
 }
 return chunks;
};

/**
 *  find relevent chunkss based on keybord matching
 * @param {Array<Object} chunks - array of chunks
 * @param {string} query -search query
 * @param {number} maxChunks - maximum chunks to return
 * @return {Array<Object>} 
 */
export const findRelevantChunks = (chunks, query, maxChunks = 3) => {
    if (!chunks || chunks.length === 0 || !query) {
        return [];
    }
    //common stop words to exclude
    const stopWords = new Set([
        'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but',
        'in', 'with', 'to', 'for', 'of', 'as', 'by','this','that','it'
    ]);

    //Extract and cleean query eord
    const queryWords = query
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopWords.has(w));

if(queryWords.length === 0) {
    //return clean chunk objects without metadata
    return chunks.slice(0, maxChunks).map(chunk => ({
        content: chunk.content,
        chunkIndex:chunk.chunkIndex,
        pageNumber:chunk.pageNumber,
        _id: chunk._id

    }));
}
const scoredChunks = chunks.map((chunk, index) => {
   const content = chunk.content.toLowerCase();
   const contentWords = content.split(/\s+/).length;
   let score =0;

   //score each query word
   for (const word of queryWords) {
    //exact word match(higher score)
    const exactMatches = (content.match(new RegExp(`\\b${word}\\b`, 'g')) || []).length;
    score += exactMatches * 3;

    //parial match (lower score)
    const partialMacthes = (content.match(new RegExp(word, 'g')) || []).length;
    score += Math.max(0,partialMacthes - exactMatches) * 1.5;
   }
   //bonus 
   const uniqueWorldsFond = queryWords.filter(word =>
    content.includes(word)
   ).length;
   if (uniqueWorldsFond > 1) {
    score += uniqueWorldsFond * 2;
   }
   //normalize by ccontent length
   const normalizedScore = score / Math.sqrt(contentWords);

   //small bonus for earlier chunks
   const positionBonus = 1 - (index / chunks.length) * 0.1;

   //return clean objecct without mongoose methdata

   return {
    content: chunk.content,
    chunkIndex: chunk.chunkIndex,
    pageNumber: chunk.pageNumber,
    _id: chunk._id,
    score: normalizedScore * positionBonus,
    rawScore : score,
    matchedWords: uniqueWorldsFond
   };
});
return scoredChunks
.filter(chunk => chunk.score >0)
.sort((a,b) => {
    if (b.score !== a.score) {
        return b.score - a.score;
    }
    if (b.matchedWords !== a.matchedWords) {
        return b.matchedWords - a.matchedWords;
    }
    return a.chunkIndex - b.chunkIndex;
    
})
.slice(0, maxChunks);
};
