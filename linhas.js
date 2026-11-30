async function buscarColaborador(colab) {
    const { data, error } = await db
        .from('colaboradores') 
        .select('nome')
        .eq('matricula', colab)
        .maybeSingle();

    if (error) {
        console.error('Erro ao buscar colaborador: ', error);
        return null;
    }
    if (!data) {
        console.warn(`Nenhum colaborador com a matrícula ${colab}`);
        return null;
    }

    console.log("Colab do Supabase:", data.nome);
    return data.nome;               // ✅ retorna o nome
}

// ✅ aguarda o resultado antes de imprimir
buscarColaborador(115123).then(nome => {
    console.log("TESTANDO O SUPABASE:", nome);
});



function addColab(colab, linhas) {
    if (!colab || !colab.matricula) {
        console.warn("Colaborador inválido ou sem matrícula:", colab);
        return false;
    }


    const chave = `linha_${String(linhas).padStart(2, '0')}`;

    if (!linhas[chave]) {
        console.warn("Linha inválida:", chave);
        return false;
    }


    const colabAlocado = linhas[chave].some(c => c.matricula === colab.matricula);
    if (colabAlocado) {
        console.warn("Colaborador já existe na linha:", colab.matricula);
        return false;
    }


    linhas[chave].push(colab);
    return true;
}



function rmvColab(linhas) {
    const chave = `linha_${String(linhas).padStart(2, '0')}`;

    if (!linhas[chave]) {
        console.warn(`Linha inexistente: ${chave}`);
        return null
    }

    if (linhas[chave].length === 0) {
        console.warn(`Linha ${chave} está vazia`);
        return null
    }
    const removido = linhas[chave].pop()
    return removido;
}